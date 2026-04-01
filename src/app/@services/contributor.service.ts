import {Injectable} from "@angular/core";
import {LocalStorageService} from "./local-storage.service";
import {ContributorAccountDto} from "./gen";

@Injectable({providedIn: "root"})
export class ContributorService {
    constructor(private ls: LocalStorageService) {
    }

    getContributorAccountFromLS(): ContributorAccountDto {
        try {
            let item = this.ls.getItem("contributorAccount");
            if (item) {
                return JSON.parse(item);
            }
        } catch (e) {
        }

        return null;
    }

    setContributorAccountToLS(contributorAccount: ContributorAccountDto) {
        this.ls.setItem("contributorAccount", JSON.stringify(contributorAccount));
    }
}
