import { Component, EventEmitter, Input, OnInit, Output } from "@angular/core";
import { CommonModule, DatePipe, NgIf } from "@angular/common";
import { FormsModule } from "@angular/forms";
import {
  Broadcast,
  GetPagedUserQuery,
  PageUserDto,
  UserControllerService,
  UserDto,
  UserProfile,
  UserProfileDto,
} from "@services/gen";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { SweetAlertService } from "@services/sweet-alert.service";
import { SpinnerComponent } from "../spinner/spinner.component";
import { NgbActiveModal, NgbPagination } from "@ng-bootstrap/ng-bootstrap";
import { BtnSpinnerComponent } from "@views/pages/@shared/btn-spinner/btn-spinner.component";
import GenderEnum = UserProfileDto.GenderEnum;
import ReligionEnum = UserProfile.ReligionEnum;

@Component({
  selector: "app-broadcast-contributor-modal",
  standalone: true,
  imports: [
    NgIf,
    FormsModule,
    TranslatePipe,
    CommonModule,
    DatePipe,
    SpinnerComponent,
    NgbPagination,
    BtnSpinnerComponent,
  ],
  templateUrl: "./broadcast-contributor-modal.component.html",
  styleUrl: "./broadcast-contributor-modal.component.scss",
})
export class BroadcastContributorModalComponent implements OnInit {
  @Output() onClose = new EventEmitter<void>();
  @Output() onSubmit = new EventEmitter<any>();
  @Input() selectedContributorList: UserDto[] = [];

  page: PageUserDto; // Store all data from API
  currentPage = 1; // Current page number
  pageSizes: number[] = [10, 20, 30]; // Dropdown options
  pageSize = 10; // Items per page
  isLoading: boolean = false;

  filterSearch: string = "";
  filterActiveStatus: string = null;
  filterRegistrationStatus: string = null;
  filterGender: string = null;
  filterReligion: string = null;
  filterMilitaryService: string = null;
  isSpecificUsers: boolean = false;

  constructor(
    private userControllerService: UserControllerService,
    private sweetAlertService: SweetAlertService,
    private translateService: TranslateService,
    public activeModal: NgbActiveModal,
  ) {}

  ngOnInit(): void {
    this.getPage();
  }

  getCommand() {
    const command = {
      filter: this.filterSearch,
      filterRoles: ["ROLE_CONTRIBUTOR"],
      filterActiveStatus: true,
      filterRegistrationStatus:
        this.filterRegistrationStatus && this.filterRegistrationStatus != "null"
          ? this.filterRegistrationStatus
          : null,
      filterGender:
        this.filterGender && this.filterGender != "null"
          ? this.filterGender
          : null,
      filterReligion:
        this.filterReligion && this.filterReligion != "null"
          ? this.filterReligion
          : null,
      filterMilitaryService:
        this.filterMilitaryService && this.filterMilitaryService != "null"
          ? this.filterMilitaryService
          : null,
      pageRequest: {
        page: this.currentPage - 1,
        size: this.pageSize,
        orders: [{ property: "id", direction: "ASC" }],
      },
    } as GetPagedUserQuery | any;

    return command;
  }

  getPage() {
    this.isLoading = true;

    const command = this.getCommand();

    this.userControllerService.getPagedUserPost(command).subscribe(
      (res) => {
        this.page = res;
        this.isLoading = false;
      },
      (error) => {
        this.isLoading = false;
      },
    );
  }

  onSearch() {
    if (this.isLoading) {
      return;
    }

    this.getPage();
  }

  onPageSizeChange() {
    this.getPage();
  }

  onReset() {
    this.filterSearch = "";
    this.filterActiveStatus = null;
    this.filterRegistrationStatus = null;
    this.getPage();
  }

  close(): void {
    this.onClose.emit();
  }

  toggleSelection(contributor: UserDto) {
    const index = this.selectedContributorList.findIndex(
      (u) => u.id === contributor.id,
    );
    if (index > -1) {
      this.selectedContributorList.splice(index, 1);
    } else {
      this.selectedContributorList.push(contributor);
    }
  }

  isSelected(contributor: UserDto): boolean {
    return this.selectedContributorList.some((u) => u.id === contributor.id);
  }

  confirmSelection() {
    // this.contributorSelected.emit(this.selectedContributorList);

    this.onSubmit.emit({
      selectedContributors: this.selectedContributorList,
      gender: this.filterGender,
      religion: this.filterReligion,
      militaryService: this.filterMilitaryService,
      isSpecificUsers: this.isSpecificUsers,
    });

    this.activeModal.close();
  }

  protected readonly GenderEnum = GenderEnum;
  protected readonly ReligionEnum = ReligionEnum;
  protected readonly Broadcast = Broadcast;
}
