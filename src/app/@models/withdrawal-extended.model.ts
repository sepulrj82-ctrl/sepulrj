import {Withdrawal, WithdrawalAttachment } from '@services/gen';

export interface WithdrawalExtended extends Withdrawal {
    withdrawalAttachments?: Array<WithdrawalAttachment>;
}
