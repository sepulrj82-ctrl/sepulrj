import {Component, Input, OnInit} from "@angular/core";
import {CommonModule, DatePipe} from "@angular/common";
import {ProfileCompletionTaskDto, UserControllerService, UserDto} from "@services/gen";
import {TranslatePipe} from "@ngx-translate/core";
import {NgbActiveModal} from "@ng-bootstrap/ng-bootstrap";
import {BtnSpinnerComponent} from "../btn-spinner/btn-spinner.component";

interface FieldVerificationItem {
    verified: boolean;
    verifiedAt: string | null;
}

interface FieldVerification {
    version: string;
    verificationDate: string;
    profile: {
        name: FieldVerificationItem;
        nricNo: FieldVerificationItem;
        militaryNo: FieldVerificationItem;
    };
    service: {
        pensionStatus: FieldVerificationItem;
        serviceStartDate: FieldVerificationItem;
        serviceEndDate: FieldVerificationItem;
        serviceReckonableDate: FieldVerificationItem;
    };
}

@Component({
    selector: "app-profile-completion-detail-modal",
    standalone: true,
    imports: [
        CommonModule,
        TranslatePipe,
        DatePipe,
        BtnSpinnerComponent,
    ],
    templateUrl: "./profile-completion-detail-modal.component.html",
    styleUrl: "./profile-completion-detail-modal.component.scss",
})
export class ProfileCompletionDetailModalComponent implements OnInit {
    @Input() task!: ProfileCompletionTaskDto;

    fieldVerification: FieldVerification | null = null;
    parseError: boolean = false;
    isClosing: boolean = false;
    ProcessStatusEnum = ProfileCompletionTaskDto.ProcessStatusEnum;
    userDto: UserDto = null!;

    constructor(public activeModal: NgbActiveModal,
        public userService: UserControllerService
    ) {}

    ngOnInit(): void {
        this.getUser();
        this.parseFieldVerification();
    }

    private getUser() {
        this.userService.getUserByUuidGet(this.task.userUuid!).subscribe({
            next: (userDto) => {
                this.userDto = userDto;
            },
            error: (err) => {
                console.error("Error fetching user data:", err);
            }
        });
    }

    parseFieldVerification(): void {
        if (!this.task?.fieldVerificationData) {
            this.parseError = true;
            return;
        }

        try {
            this.fieldVerification = JSON.parse(this.task.fieldVerificationData);
            this.parseError = false;
        } catch (error) {
            console.error("Error parsing field verification data:", error);
            this.parseError = true;
        }
    }

    close(): void {
        this.activeModal.close();
    }
}
