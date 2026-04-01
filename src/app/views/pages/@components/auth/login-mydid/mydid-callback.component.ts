import { Component } from "@angular/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { MyDidService } from "@services/mydid-service";
import {
  ContributionControllerService,
  UserControllerService,
  VerifyUserMyDidCommand,
  WithdrawalController2Service,
  WithdrawalPublicControllerService,
} from "@services/gen";
import { AuthService } from "@services/auth-service";
import { SweetAlertService } from "@services/sweet-alert.service";

@Component({
  selector: "app-mydid-callback",
  standalone: true,
  imports: [RouterLink],
  templateUrl: "./mydid-callback.component.html",
})
export class MydidCallbackComponent {
  protected errorMessage: string = "";
  private isVerifying: boolean;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private mydidService: MyDidService,
    private ws: WithdrawalController2Service,
    private wp: WithdrawalPublicControllerService,
    private cs: ContributionControllerService,
    private us: UserControllerService,
    private userControllerService: UserControllerService,
    private authService: AuthService,
    private sa: SweetAlertService,
  ) {
    this.route.queryParams.subscribe((params) => {
      const token = params["token"];
      token ? this.handleCallback(token) : this.handleError();
    });
  }

  async handleCallback(token: string) {
    console.log("Handling mydid callback:", token);
    const sessionParams = this.retrieveSessionParams();
    console.log("sessionParams:", sessionParams);
    let { operation, successUrl, errorUrl, data } = sessionParams;
    this.isVerifying = true;
    if (operation == "withdrawalBeneficiary") {
      this.mydidSuccess(operation, token, null, data, successUrl, errorUrl);
    } else {
      const isVerified = await this.mydidService
        .verifyMydidToken(token)
        .catch((res) => {
          console.log(res);
          alert(res.error.errorCode);
          this.router.navigate([errorUrl]);
          this.isVerifying = false;
          this.errorMessage = res.error.message;
          return false;
        })
        .then((result: any) => {
          console.log(result);
          this.isVerifying = false;

          if (result.status === 400) {
            alert(result.error.message);
            document.location.href = errorUrl;
            return false;
          }

          this.mydidSuccess(
            operation,
            token,
            result,
            data,
            successUrl,
            errorUrl,
          );

          return true;
        });
    }
  }

  private mydidSuccess(operation, token, result, data, successUrl, errorUrl) {
    console.log("Test 12123");

    if (operation === "login") {
      this.navigateToLogin(token);
    } else if (operation == "profile") {
      console.log("profile");

      const _command = {
        dto: data.userDto?.userProfile,
        userId: data.userDto?.id,
        userUuid: data.userDto?.uuid,
      };

      this.handleProfileUpdate(_command, result, data, successUrl);
    } else if (operation == "kiosk") {
      this.navigateToKioskLogin(token);
    } else if (operation === "withdrawal") {
      console.log("withdrawal");

      const command: VerifyUserMyDidCommand = {
        icNo: result.username,
        module: "withdrawal",
        docUuid: data.withdrawalUuid,
      };

      console.log(command);

      this.us.verifyUserMyDidPost(command).subscribe(
        (res) => {
          if (res) {
            this.ws
              .submitWithdrawalPost({
                withdrawalUuid: command["docUuid"],
              })
              .subscribe(
                (x) => {
                  console.log("1");
                  document.location.href = successUrl;
                },
                (error) => {
                  console.log("2");
                  document.location.href = errorUrl;
                },
              );
          } else {
            console.log("3");
            document.location.href = errorUrl;
          }
        },
        (error) => {
          // document.location.href = errorUrl;
        },
      );
    } else if (operation === "withdrawalBeneficiary") {
      console.log("withdrawalBeneficiary");

      const _command = {
        withdrawalUuid: data.withdrawalUuid,
        token: token,
      };

      this.wp
        .myDidBeneficiaryValidPost(
          _command,
          "body",
          false,
          // bypass the literal-type check
          { httpHeaderAccept: "application/json" as any },
        )
        .subscribe(
          (x) => {
            this.wp
              .submitWithdrawal3Post(
                {
                  withdrawalUuid: data.withdrawalUuid,
                },
                "body",
                false,
                // bypass the literal-type check
                { httpHeaderAccept: "application/json" as any },
              )
              .subscribe(
                (x) => {
                  document.location.href = successUrl;
                },
                (error) => {
                  document.location.href = errorUrl;
                },
              );
          },
          (error) => {
            console.log(error);

            alert(error.error.message);
            // this.sa.errorMessage("error", error.error.message).then(() => {
            //   document.location.href = errorUrl;
            // });
            // alert(error);
            //
          },
        );
    } else if (operation === "contribution") {
      console.log("contribution");
      const command: VerifyUserMyDidCommand = {
        icNo: result.username,
        module: "contribution",
        docUuid: data.contributionUuid,
      };

      this.us.verifyUserMyDidPost(command).subscribe(
        (res) => {
          if (res) {
            this.cs
              .submitContributionPost({
                contributionUuid: command["docUuid"],
              })
              .subscribe(
                (x) => {
                  document.location.href = successUrl;
                },
                (error) => {
                  document.location.href = errorUrl;
                },
              );
          } else {
            document.location.href = errorUrl;
          }
        },
        (error) => {
          document.location.href = errorUrl;
        },
      );
    }
  }

  private handleProfileUpdate(_command, result, data, successUrl) {
    console.log(_command);

    const verify: VerifyUserMyDidCommand = {
      icNo: result.username,
      module: "profile",
      docUuid: _command.userId,
    };

    this.us.verifyUserMyDidPost(verify).subscribe(
      (res) => {
        if (res) {
          this.userControllerService.upsertUserProfilePost(_command).subscribe(
            (res) => {
              if (res) {
                window.location.href = successUrl + "?updated=true";
              } else {
                this.authService.logout();
              }
            },
            (error) => {
              this.authService.logout();
            },
          );
        } else {
          this.authService.logout();
        }
      },
      (error) => {
        this.authService.logout();
      },
    );
  }

  private handleError(): void {
    console.error("Token not found in query parameters");
    this.errorMessage = "Login failed. Please try again.";
  }

  private retrieveSessionParams(): any {
    return this.mydidService.getCallbackData();
  }

  private navigateToLogin(token: string): void {
    this.router
      .navigate(["/auth/login"], {
        queryParams: {
          src: "mydid",
          status: "success",
          token: token,
        },
      })
      .then(() => {
        console.log("Navigation to login page successful");
      });
  }

  private navigateToKioskLogin(token: string): void {
    this.router
      .navigate(["/auth/kiosk-login"], {
        queryParams: {
          src: "mydid",
          status: "success",
          token: token,
        },
      })
      .then(() => {
        console.log("Navigation to login page successful");
      });
  }
}
