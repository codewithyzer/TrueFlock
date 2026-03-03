import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Trueflock } from "../target/types/trueflock";
import { Keypair, SystemProgram, PublicKey } from "@solana/web3.js";
import { BN } from "bn.js";
import { assert } from "chai";

describe("trueflock", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.trueflock as Program<Trueflock>;
  const authorityWallet = provider.wallet as anchor.Wallet;

  const supplier = Keypair.generate();
  const certifier = Keypair.generate();

  before(async () => {
    // Localnet funding
    await provider.connection.confirmTransaction(
      await provider.connection.requestAirdrop(supplier.publicKey, 2 * anchor.web3.LAMPORTS_PER_SOL)
    );
    await provider.connection.confirmTransaction(
      await provider.connection.requestAirdrop(certifier.publicKey, 2 * anchor.web3.LAMPORTS_PER_SOL)
    );
  });

  it("Initialize Authority", async () => {
    // Anchor can derive the authority PDA from seeds, so we only provide non-derivable accounts.
    const tx = await program.methods
      .initializeAuthority()
      .accounts({
        authorityKey: authorityWallet.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    console.log("Initialize authority tx:", tx);

    const [authorityPda] = PublicKey.findProgramAddressSync([Buffer.from("authority")], program.programId);
    const authorityAccount = await program.account.authority.fetch(authorityPda);
    assert(authorityAccount.authority.equals(authorityWallet.publicKey));
  });

  it("Complete Workflow (Supplier → Certifier → Ingredient Verification)", async () => {
    const [authorityPda] = PublicKey.findProgramAddressSync([Buffer.from("authority")], program.programId);

    // Supplier participant PDA (we need it for later accounts like create_ingredient)
    const [supplierPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("participant"), supplier.publicKey.toBuffer()],
      program.programId
    );

    // 1) Supplier applies role
    await program.methods
      .applyRole({ supplier: {} })
      .accounts({
        applicant: supplier.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([supplier])
      .rpc();

    // 2) Authority approves supplier
    await program.methods
      .approveParticipant(true)
      .accounts({
        participant: supplierPda,
        approver: authorityWallet.publicKey,
      })
      .rpc();

    // 3) Supplier creates ingredient
    const ingredientId = new BN(1);
    const [ingredientPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("ingredient"), supplierPda.toBuffer(), ingredientId.toBuffer("le", 8)],
      program.programId
    );

    await program.methods
      .createIngredient(ingredientId, "Corn", "Organic corn feed ingredient")
      .accounts({
        supplier: supplierPda,
        supplierPayer: supplier.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([supplier])
      .rpc();

    // Certifier participant PDA
    const [certifierPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("participant"), certifier.publicKey.toBuffer()],
      program.programId
    );

    // 4) Certifier applies role
    await program.methods
      .applyRole({ certifier: {} })
      .accounts({
        applicant: certifier.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([certifier])
      .rpc();

    // 5) Authority approves certifier
    await program.methods
      .approveParticipant(true)
      .accounts({
        participant: certifierPda,
        approver: authorityWallet.publicKey,
      })
      .rpc();

    // 6) Certifier verifies ingredient
    await program.methods
      .verifyIngredient(true)
      .accounts({
        certifier: certifierPda,
        ingredient: ingredientPda,
        certifierPayer: certifier.publicKey,
      })
      .signers([certifier])
      .rpc();

    // Verify final state
    const ingredientAccount = await program.account.ingredient.fetch(ingredientPda);
    assert(ingredientAccount.halalStatus.approved !== undefined);
    assert.equal(ingredientAccount.name, "Corn");
    assert(ingredientAccount.ingredientId.eq(ingredientId));

    console.log("✅ Workflow test passed!");
  });
});