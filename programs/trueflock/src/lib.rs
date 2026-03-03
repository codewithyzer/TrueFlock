use anchor_lang::prelude::*;

declare_id!("5wQ2K7bxWzha1qHCH8xMiE7Absf1Fhjyr1gvvWoLSAzg");

#[program]
pub mod trueflock {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        msg!("Greetings from: {:?}", ctx.program_id);
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
