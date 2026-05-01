use anchor_lang::prelude::*;

declare_id!("4UaaemazTdreX4RUodXGcYwJMAHbu7xHv8d65YQ89QC6");

#[program]
pub mod trueflock {
    use super::*;

    pub fn initialize_authority(ctx: Context<InitializeAuthority>) -> Result<()> {
        let authority = &mut ctx.accounts.authority;
        authority.authority = ctx.accounts.authority_key.key();
        authority.bump = ctx.bumps.authority;

        emit!(AuditEvent {
            action: "initialize_authority".to_string(),
            actor: ctx.accounts.authority_key.key(),
            related_account: ctx.accounts.authority.key(),
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }

    pub fn apply_role(ctx: Context<ApplyRole>, role: Role) -> Result<()> {
        let participant = &mut ctx.accounts.participant;
        participant.wallet = ctx.accounts.applicant.key();
        participant.role = role;
        participant.approval_status = ApprovalStatus::Pending;
        participant.bump = ctx.bumps.participant;

        emit!(AuditEvent {
            action: "apply_role".to_string(),
            actor: ctx.accounts.applicant.key(),
            related_account: ctx.accounts.participant.key(),
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }

    pub fn approve_participant(ctx: Context<ApproveParticipant>, approved: bool) -> Result<()> {
        require!(
            ctx.accounts.authority.authority == ctx.accounts.approver.key(),
            TrueFlockError::Unauthorized
        );

        let participant = &mut ctx.accounts.participant;
        participant.approval_status = if approved {
            ApprovalStatus::Approved
        } else {
            ApprovalStatus::Rejected
        };

        emit!(AuditEvent {
            action: "approve_participant".to_string(),
            actor: ctx.accounts.approver.key(),
            related_account: ctx.accounts.participant.key(),
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }

    pub fn create_ingredient(
        ctx: Context<CreateIngredient>,
        ingredient_id: u64,
        name: String,
        description: String,
    ) -> Result<()> {
        let ingredient = &mut ctx.accounts.ingredient;

        // supplier is a Participant PDA; store both for clarity
        ingredient.supplier_participant = ctx.accounts.supplier.key();
        ingredient.supplier_wallet = ctx.accounts.supplier.wallet;
        ingredient.ingredient_id = ingredient_id;
        ingredient.name = name;
        ingredient.description = description;
        ingredient.halal_status = HalalStatus::Pending;
        ingredient.created_at = Clock::get()?.unix_timestamp;
        ingredient.bump = ctx.bumps.ingredient;

        emit!(AuditEvent {
            action: "create_ingredient".to_string(),
            actor: ctx.accounts.supplier_payer.key(),
            related_account: ctx.accounts.ingredient.key(),
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }

    pub fn verify_ingredient(ctx: Context<VerifyIngredient>, approved: bool) -> Result<()> {
        // certifier participant already constrained in accounts
        let ingredient = &mut ctx.accounts.ingredient;

        ingredient.halal_status = if approved {
            HalalStatus::Approved
        } else {
            HalalStatus::Rejected
        };

        emit!(AuditEvent {
            action: "verify_ingredient".to_string(),
            actor: ctx.accounts.certifier_payer.key(),
            related_account: ctx.accounts.ingredient.key(),
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }

    pub fn set_participant_profile(ctx: Context<SetParticipantProfile>, organization_name: String) -> Result<()> {
        let profile = &mut ctx.accounts.profile;
        profile.participant = ctx.accounts.participant.key();
        profile.organization_name = organization_name;
        profile.bump = ctx.bumps.profile;

        emit!(AuditEvent {
            action: "set_participant_profile".to_string(),
            actor: ctx.accounts.signer.key(),
            related_account: ctx.accounts.participant.key(),
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }

    pub fn create_batch(ctx: Context<CreateBatch>, batch_id: u64, ingredients: Vec<Pubkey>) -> Result<()> {
        // OPTIONAL: enforce only approved ingredients in v1 (skip for speed)
        let batch = &mut ctx.accounts.batch;
        batch.manufacturer_participant = ctx.accounts.manufacturer.key();
        batch.manufacturer_wallet = ctx.accounts.manufacturer.wallet;
        batch.batch_id = batch_id;
        batch.ingredients = ingredients;
        batch.certified = false;
        batch.certificate = None;
        batch.created_at = Clock::get()?.unix_timestamp;
        batch.bump = ctx.bumps.batch;

        emit!(AuditEvent {
            action: "create_batch".to_string(),
            actor: ctx.accounts.manufacturer_payer.key(),
            related_account: ctx.accounts.batch.key(),
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }

    pub fn issue_certificate(ctx: Context<IssueCertificate>, certificate_id: String) -> Result<()> {
        require!(!ctx.accounts.batch.certified, TrueFlockError::AlreadyCertified);

        let certificate = &mut ctx.accounts.certificate;
        certificate.batch = ctx.accounts.batch.key();
        certificate.certifier_participant = ctx.accounts.certifier.key();
        certificate.certifier_wallet = ctx.accounts.certifier.wallet;
        certificate.certificate_id = certificate_id;
        certificate.issued_at = Clock::get()?.unix_timestamp;
        certificate.is_revoked = false;
        certificate.bump = ctx.bumps.certificate;

        // mark batch as certified and link certificate
        let batch = &mut ctx.accounts.batch;
        batch.certified = true;
        batch.certificate = Some(ctx.accounts.certificate.key());

        emit!(AuditEvent {
            action: "issue_certificate".to_string(),
            actor: ctx.accounts.certifier_payer.key(),
            related_account: ctx.accounts.certificate.key(),
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }

    pub fn flag_batch(ctx: Context<FlagBatch>, reason: String) -> Result<()> {
        require!(
            ctx.accounts.batch.certified,
            TrueFlockError::BatchNotCertified
        );

        let flag = &mut ctx.accounts.flag;
        flag.batch = ctx.accounts.batch.key();
        flag.certifier_participant = ctx.accounts.certifier.key();
        flag.certifier_wallet = ctx.accounts.certifier.wallet;
        flag.reason = reason;
        flag.flagged_at = Clock::get()?.unix_timestamp;
        flag.bump = ctx.bumps.flag;

        emit!(AuditEvent {
            action: "flag_batch".to_string(),
            actor: ctx.accounts.certifier_payer.key(),
            related_account: ctx.accounts.batch.key(),
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }

    pub fn distribute_batch(ctx: Context<DistributeBatch>, destination: String) -> Result<()> {
        require!(
            ctx.accounts.batch.certified,
            TrueFlockError::BatchNotCertified
        );
        require!(
            destination.len() <= 200,
            TrueFlockError::DestinationTooLong
        );

        let distribution = &mut ctx.accounts.distribution;
        distribution.batch = ctx.accounts.batch.key();
        distribution.distributor_participant = ctx.accounts.distributor.key();
        distribution.distributor_wallet = ctx.accounts.distributor.wallet;
        distribution.destination = destination;
        distribution.distributed_at = Clock::get()?.unix_timestamp;
        distribution.bump = ctx.bumps.distribution;

        emit!(AuditEvent {
            action: "distribute_batch".to_string(),
            actor: ctx.accounts.distributor_payer.key(),
            related_account: ctx.accounts.distribution.key(),
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }
}

#[event]
pub struct AuditEvent {
    pub action: String,
    pub actor: Pubkey,
    pub related_account: Pubkey,
    pub timestamp: i64,
}

#[derive(Accounts)]
pub struct InitializeAuthority<'info> {
    #[account(
        init,
        payer = authority_key,
        space = 8 + Authority::INIT_SPACE,
        seeds = [b"authority"],
        bump
    )]
    pub authority: Account<'info, Authority>,

    #[account(mut)]
    pub authority_key: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ApplyRole<'info> {
    #[account(
        seeds = [b"authority"],
        bump = authority.bump
    )]
    pub authority: Account<'info, Authority>,

    #[account(
        init,
        payer = applicant,
        space = 8 + Participant::INIT_SPACE,
        seeds = [b"participant", applicant.key().as_ref()],
        bump
    )]
    pub participant: Account<'info, Participant>,

    #[account(mut)]
    pub applicant: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ApproveParticipant<'info> {
    #[account(
        seeds = [b"authority"],
        bump = authority.bump
    )]
    pub authority: Account<'info, Authority>,

    #[account(mut)]
    pub participant: Account<'info, Participant>,

    #[account(mut)]
    pub approver: Signer<'info>,
}

#[derive(Accounts)]
#[instruction(ingredient_id: u64)]
pub struct CreateIngredient<'info> {
    #[account(
        seeds = [b"authority"],
        bump = authority.bump
    )]
    pub authority: Account<'info, Authority>,

    #[account(
        constraint = supplier.role == Role::Supplier @ TrueFlockError::InvalidRole,
        constraint = supplier.approval_status == ApprovalStatus::Approved @ TrueFlockError::NotApproved
    )]
    pub supplier: Account<'info, Participant>,

    #[account(
        init,
        payer = supplier_payer,
        space = 8 + Ingredient::INIT_SPACE,
        seeds = [b"ingredient", supplier.key().as_ref(), &ingredient_id.to_le_bytes()],
        bump
    )]
    pub ingredient: Account<'info, Ingredient>,

    #[account(mut)]
    pub supplier_payer: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct VerifyIngredient<'info> {
    #[account(
        seeds = [b"authority"],
        bump = authority.bump
    )]
    pub authority: Account<'info, Authority>,

    #[account(
        constraint = certifier.role == Role::Certifier @ TrueFlockError::InvalidRole,
        constraint = certifier.approval_status == ApprovalStatus::Approved @ TrueFlockError::NotApproved
    )]
    pub certifier: Account<'info, Participant>,

    #[account(mut)]
    pub ingredient: Account<'info, Ingredient>,

    #[account(mut)]
    pub certifier_payer: Signer<'info>,
}

#[derive(Accounts)]
pub struct SetParticipantProfile<'info> {
    pub participant: Account<'info, Participant>,

    #[account(
        init,
        payer = signer,
        space = 8 + ParticipantProfile::INIT_SPACE,
        seeds = [b"participant_profile", participant.key().as_ref()],
        bump
    )]
    pub profile: Account<'info, ParticipantProfile>,

    #[account(mut)]
    pub signer: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(batch_id: u64)]
pub struct CreateBatch<'info> {
    #[account(
        seeds = [b"authority"],
        bump = authority.bump
    )]
    pub authority: Account<'info, Authority>,

    #[account(
        constraint = manufacturer.role == Role::Manufacturer @ TrueFlockError::InvalidRole,
        constraint = manufacturer.approval_status == ApprovalStatus::Approved @ TrueFlockError::NotApproved
    )]
    pub manufacturer: Account<'info, Participant>,

    #[account(
        init,
        payer = manufacturer_payer,
        space = 8 + FeedBatch::INIT_SPACE,
        seeds = [b"batch", manufacturer.key().as_ref(), &batch_id.to_le_bytes()],
        bump
    )]
    pub batch: Account<'info, FeedBatch>,

    #[account(mut)]
    pub manufacturer_payer: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct IssueCertificate<'info> {
    #[account(
        seeds = [b"authority"],
        bump = authority.bump
    )]
    pub authority: Account<'info, Authority>,

    #[account(
        constraint = certifier.role == Role::Certifier @ TrueFlockError::InvalidRole,
        constraint = certifier.approval_status == ApprovalStatus::Approved @ TrueFlockError::NotApproved
    )]
    pub certifier: Account<'info, Participant>,

    #[account(mut)]
    pub batch: Account<'info, FeedBatch>,

    #[account(
        init,
        payer = certifier_payer,
        space = 8 + Certificate::INIT_SPACE,
        seeds = [b"certificate", batch.key().as_ref()],
        bump
    )]
    pub certificate: Account<'info, Certificate>,

    #[account(mut)]
    pub certifier_payer: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct FlagBatch<'info> {
    #[account(
        constraint = certifier.role == Role::Certifier @ TrueFlockError::InvalidRole,
        constraint = certifier.approval_status == ApprovalStatus::Approved @ TrueFlockError::NotApproved
    )]
    pub certifier: Account<'info, Participant>,

    #[account(mut)]
    pub batch: Account<'info, FeedBatch>,

    #[account(
        init,
        payer = certifier_payer,
        space = 8 + BatchFlag::INIT_SPACE,
        seeds = [b"batch_flag", batch.key().as_ref()],
        bump
    )]
    pub flag: Account<'info, BatchFlag>,

    #[account(mut)]
    pub certifier_payer: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct DistributeBatch<'info> {
    #[account(
        constraint = distributor.role == Role::Distributor @ TrueFlockError::InvalidRole,
        constraint = distributor.approval_status == ApprovalStatus::Approved @ TrueFlockError::NotApproved
    )]
    pub distributor: Account<'info, Participant>,

    pub batch: Account<'info, FeedBatch>,

    #[account(
        init,
        payer = distributor_payer,
        space = 8 + Distribution::INIT_SPACE,
        seeds = [b"distribution", batch.key().as_ref()],
        bump
    )]
    pub distribution: Account<'info, Distribution>,

    #[account(mut)]
    pub distributor_payer: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[account]
#[derive(InitSpace)]
pub struct Authority {
    pub authority: Pubkey,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Participant {
    pub wallet: Pubkey,
    pub role: Role,
    pub approval_status: ApprovalStatus,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct ParticipantProfile {
    pub participant: Pubkey,
    #[max_len(100)]
    pub organization_name: String,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Ingredient {
    pub supplier_participant: Pubkey,
    pub supplier_wallet: Pubkey,
    pub ingredient_id: u64,
    #[max_len(100)]
    pub name: String,
    #[max_len(500)]
    pub description: String,
    pub halal_status: HalalStatus,
    pub created_at: i64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct FeedBatch {
    pub manufacturer_participant: Pubkey,
    pub manufacturer_wallet: Pubkey,
    pub batch_id: u64,
    #[max_len(20)]
    pub ingredients: Vec<Pubkey>,
    pub certified: bool,
    pub certificate: Option<Pubkey>,
    pub created_at: i64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Certificate {
    pub batch: Pubkey,
    pub certifier_participant: Pubkey,
    pub certifier_wallet: Pubkey,
    #[max_len(100)]
    pub certificate_id: String,
    pub issued_at: i64,
    pub is_revoked: bool,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct BatchFlag {
    pub batch: Pubkey,
    pub certifier_participant: Pubkey,
    pub certifier_wallet: Pubkey,
    #[max_len(200)]
    pub reason: String,
    pub flagged_at: i64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Distribution {
    pub batch: Pubkey,
    pub distributor_participant: Pubkey,
    pub distributor_wallet: Pubkey,
    #[max_len(200)]
    pub destination: String,
    pub distributed_at: i64,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq, InitSpace)]
pub enum Role {
    Supplier,
    Manufacturer,
    Certifier,
    Distributor,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq, InitSpace)]
pub enum ApprovalStatus {
    Pending,
    Approved,
    Rejected,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq, InitSpace)]
pub enum HalalStatus {
    Pending,
    Approved,
    Rejected,
}


#[error_code]
pub enum TrueFlockError {
    #[msg("Unauthorized access")]
    Unauthorized,
    #[msg("Account not approved")]
    NotApproved,
    #[msg("Invalid role for this operation")]
    InvalidRole,
    #[msg("Ingredient not approved")]
    IngredientNotApproved,
    #[msg("Batch already certified")]
    AlreadyCertified,
    #[msg("Batch not certified")]
    BatchNotCertified,
    #[msg("Destination string too long (max 200 characters)")]
    DestinationTooLong,
}