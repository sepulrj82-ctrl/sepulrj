import {Component, OnInit} from "@angular/core";
import {
    AppConfig,
    AppConfigControllerService,
    CommonControllerService,
    GetPagedAppConfigQuery,
    PageAppConfig,
    UpdateAppConfigListCommand,
    UserControllerService,
    UserDto,
} from "../../../../../../@services/gen";
import {
    FormBuilder,
    FormsModule,
    NgForm,
    ReactiveFormsModule,
} from "@angular/forms";
import {AuthService} from "../../../../../../@services/auth-service";
import {
    KeyValuePipe,
    NgClass,
    NgForOf,
    NgIf, NgSwitch, NgSwitchCase,
    TitleCasePipe,
} from "@angular/common";
import {SpinnerComponent} from "../../../../@shared/spinner/spinner.component";
import {BtnSpinnerComponent} from "../../../../@shared/btn-spinner/btn-spinner.component";
import {salutationModel} from "../../../../../../@models/salutation.model";
import {SweetAlertService} from "../../../../../../@services/sweet-alert.service";
import {TranslatePipe} from "@ngx-translate/core";
import {LangService} from "../../../../../../@services/lang.service";
import {BtnProcessComponent} from "../../../../@shared/btn-process/btn-process.component";

@Component({
    selector: "app-general",
    standalone: true,
    imports: [
        ReactiveFormsModule,
        FormsModule,
        NgIf,
        NgClass,
        SpinnerComponent,
        BtnSpinnerComponent,
        BtnProcessComponent,
        TranslatePipe,
        TitleCasePipe,
        KeyValuePipe,
        NgForOf,
        NgSwitch,
        NgSwitchCase
    ],
    templateUrl: "./general.component.html",
    styleUrl: "./general.component.scss",
})
export class GeneralComponent implements OnInit {
    userDto: UserDto;
    action: String = "view";
    isLoading: boolean = false;
    isSubmitting: boolean = false;
    protected readonly salutations = salutationModel;
    appConfigs: AppConfig[] = [];
    page: PageAppConfig; // Store all data from API
    groupedConfigs: { [key: string]: AppConfig[] } = {};

    constructor(
        private fb: FormBuilder,
        protected ls: LangService,
        private authService: AuthService,
        private sweetAlertService: SweetAlertService,
        private userControllerService: UserControllerService,
        private commonControllerService: CommonControllerService,
        private appConfigControllerService: AppConfigControllerService
    ) {
    }

    ngOnInit(): void {
        this.isLoading = true;
        this.userDto = this.authService.getUser();
        this.getAppConfigPage();
    }

    getAppConfigPage() {
        this.isLoading = true;

        const command = {
            filter: "",
            pageRequest: {
                page: 0,
                size: 50,
                orders: [{property: "id", direction: "DESC"}],
            },
        } as GetPagedAppConfigQuery;

        this.appConfigControllerService.getPagedAppConfigPost(command).subscribe(
            (res) => {
                this.page = res;
                this.appConfigs = this.page.content;
                this.groupConfigs();
                this.isLoading = false;
            },
            (error) => {
                this.isLoading = false;
            },
        );
    }

    groupConfigs(): void {
        this.groupedConfigs = this.appConfigs.reduce(
            (acc: { [key: string]: AppConfig[] }, config: AppConfig) => {
                if (!acc[config.moduleCode]) {
                    acc[config.moduleCode] = [];
                }

                // Assert config.value as a string or boolean
                if (config.value === "true") {
                    config.value = true as any; // Type assertion to allow boolean value
                } else if (config.value === "false") {
                    config.value = false as any; // Type assertion to allow boolean value
                }

                acc[config.moduleCode].push(config);
                return acc;
            },
            {},
        );
    }

    prepare(): UpdateAppConfigListCommand {
        for (let appConfig of this.appConfigs) {
            appConfig.value = appConfig.value.toString();
        }

        let _model: AppConfig[] = {...this.appConfigs} as AppConfig[];

        return {appConfigs: Object.values(_model)};
    }

    onSubmit(form: NgForm) {
        if (this.isSubmitting) {
            return;
        }

        if (!form.form.valid) {
            form.form.markAllAsTouched();
            this.isSubmitting = false;
            return;
        }

        this.sweetAlertService.confirmAction("update").then((result) => {
            if (result.isConfirmed) {
                this.isSubmitting = true;

                const _command = this.prepare();

                console.log(_command);
                this.appConfigControllerService
                    .updateAppConfigListPut(_command)
                    .subscribe(
                        (res) => {
                            this.isSubmitting = false;
                            this.sweetAlertService.successMessage("update");
                        },
                        (error) => {
                            this.isSubmitting = false;
                            this.sweetAlertService.errorMessage(
                                "update",
                                error?.error?.message,
                            );
                        },
                    );
            } else {
                this.isSubmitting = false;
            }
        });
    }
}
