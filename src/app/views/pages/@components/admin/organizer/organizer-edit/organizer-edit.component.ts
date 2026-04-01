import { Component, OnInit } from "@angular/core";
import { FormsModule, NgForm } from "@angular/forms";
import { NgIf, NgClass } from "@angular/common";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { ActivatedRoute, Router } from "@angular/router";
import { BtnSpinnerComponent } from "../../../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import {
    EInvitationControllerService,
    EInvitationOrganizerDto,
    UpsertOrganizerCommand
} from "../../../../../../@services/gen";
import {CardHeaderComponent} from "@views/pages/@shared/card/card-header/card-header.component";
import {BtnProcessComponent} from "@views/pages/@shared/btn-process/btn-process.component";
import {CardFooterComponent} from "@views/pages/@shared/card/card-footer/card-footer.component";

@Component({
    selector: "app-organizer-edit",
    standalone: true,
    imports: [
        FormsModule,
        NgIf,
        NgClass,
        TranslatePipe,
        CardComponent,
        CardContentComponent,
        BtnProcessComponent,
        CardFooterComponent,
    ],
    templateUrl: "./organizer-edit.component.html",
    styleUrls: ["./organizer-edit.component.scss"],
})
export class OrganizerEditComponent implements OnInit {
    organizerDto: EInvitationOrganizerDto;
    id: string;
    isLoading: boolean = false;
    isSubmitting: boolean = false;
    isEditMode = false;

    constructor(
        private router: Router,
        private route: ActivatedRoute,
        private alertService: SweetAlertService,
        private invitationService: EInvitationControllerService,
        private tl: TranslateService,
    ) {}

    ngOnInit(): void {
        this.route.queryParams.subscribe((params) => {
            this.id = params["id"] ? params["id"] : null;
            if (this.id) {
                this.isEditMode = true;
                this.getOrganizer();
            } else {
                this.initOrganizer();
            }
        });
    }

    initOrganizer() {
        this.organizerDto = {
            sequence : 1,
            showField : false
        } as EInvitationOrganizerDto;
    }

    getOrganizer() {
        this.isLoading = true;
        this.invitationService.getOrganizerByIdGet(Number(this.id)).subscribe({
            next: (res) => {
                this.organizerDto = res;
                this.isLoading = false;
            },
            error: (error) => {
                this.isLoading = false;
                console.error('Error loading organizer:', error);
                this.alertService.errorMessage(
                    "update",
                    this.tl.instant("common.errorLoadingData"),
                    "Error"
                );
                this.router.navigateByUrl("admin/organizer/list");
            }
        });
    }

    onSubmit(form: NgForm) {

        if (this.isSubmitting) return;


        if (!form.form.valid) {
            form.form.markAllAsTouched();
            this.isSubmitting = false;
            return;
        }

        this.alertService.confirmAction("update").then((result) => {
            if (result.isConfirmed) {
                this.isSubmitting = true;

                const command: UpsertOrganizerCommand = {
                    organizer: this.organizerDto
                };

                this.invitationService.upsertOrganizerPost(command).subscribe({
                    next: (res) => {
                        this.organizerDto = res;
                        this.isSubmitting = false;
                        this.alertService.successMessage(
                            this.isEditMode ? "update" : "create"
                        );
                        this.router.navigateByUrl("admin/organizer/list");
                    },
                    error: (error) => {
                        this.isSubmitting = false;
                        console.error('Error saving organizer:', error);
                        this.alertService.errorMessage(
                            this.isEditMode ? "update" : "create",
                            error?.error?.message || "Failed to save organizer"
                        );
                    }
                });
            } else {
                this.isSubmitting = false;
            }
        });
    }

    onBack() {
        this.router.navigateByUrl("/admin/organizer/list");
    }
}
