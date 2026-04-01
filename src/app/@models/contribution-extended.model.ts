import {Contribution, ContributionHistory, Withdrawal, WithdrawalAttachment} from '@services/gen';

export interface ContributionExtended extends Contribution {
    contributionHistories?: Array<ContributionHistory>;
}
