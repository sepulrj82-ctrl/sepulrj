import { Injectable } from "@angular/core";
import { LocalStorageService } from "./local-storage.service";
import { environment } from "../../environments/environment";
import { AuthControllerService, SimpleUserDto } from "./gen";

export enum MyDidAuthOperation {
  kiosk = "kiosk",
  login = "login",
  signup = "signup",
  withdrawal = "withdrawal",
  withdrawalBeneficiary = "withdrawalBeneficiary",
  contribution = "contribution",
  profile = "profile",
}

@Injectable({
  providedIn: "root",
})
export class MyDidService {
  constructor(
    private ls: LocalStorageService,
    private as: AuthControllerService,
  ) {}

  public redirectToMydid(
    operation: MyDidAuthOperation,
    successUrl?: string,
    errorUrl?: string,
    data?: { [key: string]: any },
  ): void {
    this.ls.setItem(
      "mydid",
      JSON.stringify({ operation, successUrl, errorUrl, data }),
    );
    window.open(environment.mydidProxyUrl, "_self");
  }

  getCallbackData() {
    const item = this.ls.getItem("mydid");
    return item ? JSON.parse(item) : null;
  }

  async verifyMydidToken(token: string) {
    return this.as
      .verifyMydidPost(token)
      .toPromise()
      .then((result: SimpleUserDto) => {
        return result;
      })
      .catch((error) => {
        console.log(error);
        return error;
      });
  }
}
