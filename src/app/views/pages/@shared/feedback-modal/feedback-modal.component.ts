import {Component, EventEmitter, Input, OnInit, Output} from "@angular/core";
import {NgClass, NgForOf, NgIf, TitleCasePipe} from "@angular/common";
import {FormsModule, NgForm} from "@angular/forms";
import {
  AppConfigControllerService,
  GetPagedPointOfInterestQuery, Inquiry,
  InquiryControllerService,
  InquiryDto, InquiryMessage,
  MessageTemplateConfigControllerService,
  PointOfInterestControllerService,
  PointOfInterestDto,
  UpsertInquiryCommand, User,
  UserControllerService,
  UserDto
} from "../../../../@services/gen";
import {SweetAlertService} from "../../../../@services/sweet-alert.service";
import {ActivatedRoute, Router} from "@angular/router";
import {AuthService} from "../../../../@services/auth-service";
import {HttpClient} from "@angular/common/http";
import {BtnSpinnerComponent} from "../btn-spinner/btn-spinner.component";
import {TranslatePipe, TranslateService} from "@ngx-translate/core";
import {LangService} from "../../../../@services/lang.service";
import TypeEnum = InquiryDto.TypeEnum;

@Component({
  selector: "app-feedback-modal",
  standalone: true,
  imports: [
    NgClass,
    FormsModule,
    BtnSpinnerComponent,
    TitleCasePipe,
    NgForOf,
    NgIf,
    TranslatePipe,
  ],
  templateUrl: "./feedback-modal.component.html",
  styleUrl: "./feedback-modal.component.scss",
})
export class FeedbackModalComponent implements OnInit {
  @Output() onSubmit = new EventEmitter<boolean>();
  @Output() onCancel = new EventEmitter<void>();
  @Input() pointOfInterestId!: number;

  id: number;
  inquiryDto: InquiryDto;
  currentUserDto: any;
  userDto: UserDto;
  isSubmitting: boolean = false;
  isLoading: boolean = false;
  types: { key: string; value: string }[] = [];
  rating = 0;
  stars = [];
  defaultStars = 0;
  comment = "";
  poiList: PointOfInterestDto[] = [];
  type: InquiryDto.TypeEnum;
  messageValue = "";

  constructor(
    private inquiryControllerService: InquiryControllerService,
    private sweetAlertService: SweetAlertService,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private appConfigControllerService: AppConfigControllerService,
    private pointOfInterestControllerService: PointOfInterestControllerService,
    private httpClient: HttpClient,
    private messageTemplateConfigControllerService: MessageTemplateConfigControllerService,
    private userControllerService: UserControllerService,
    protected langService: LangService,
    private tl: TranslateService,
  ) {
    this.getStarSetting();
    this.getPOI();
  }

  ngOnInit(): void {
    this.currentUserDto = this.authService.getUser();
    this.initInquiry();
    this.getProfile();
  }

  initInquiry() {
    this.inquiryDto = {} as InquiryDto;
    this.inquiryDto.type = TypeEnum.Feedback;
  }

  rate(star: number) {
    this.rating = star;
  }

  protected readonly InquiryDto = InquiryDto;

  getStarSetting() {
    this.appConfigControllerService
      .getAppConfigByKeyGet("feedback.totalStars")
      .subscribe((res) => {
        this.stars = Array(+res.value).fill(0);
        console.log(res.value);
      });

    this.appConfigControllerService
      .getAppConfigByKeyGet("feedback.defaultSelectedStar")
      .subscribe((res) => {
        this.defaultStars = +res.value;
        this.rating = this.defaultStars;
      });
  }

  getProfile() {
    this.userControllerService
      .getUserByUuidGet(this.currentUserDto.uuid)
      .subscribe(
        (res) => {
          this.userDto = res;
        },
        (error) => {},
      );
  }

  getPOI() {
    const command = {
      pageRequest: {
        page: 0,
        size: 100,
        orders: [{ property: "id", direction: "ASC" }],
      },
    } as GetPagedPointOfInterestQuery;

    this.pointOfInterestControllerService
      .getPagedPointOfInterestPost(command)
      .subscribe((res) => {
        this.poiList = res.content;
      });
  }

  getPoiById(pointOfInterestId) {
    return this.poiList.find((x) => x.id === +pointOfInterestId);
  }

  prepare(): UpsertInquiryCommand {
    let _model: Inquiry = { ...this.inquiryDto } as InquiryDto;

    //Inquiry
    this.inquiryDto.pointOfInterest = this.getPoiById(this.pointOfInterestId);

    _model.pointOfInterest = this.inquiryDto.pointOfInterest;
    _model.subject = this.inquiryDto.pointOfInterest.descriptionEn;

    //Feedback
    _model.fromUser = { id: this.currentUserDto.id } as User;
    _model.status = Inquiry.StatusEnum.New;

    let inquiryMessage = {
      message: this.sanitizeContent(this.messageValue),
      user: { id: this.currentUserDto.id },
    } as InquiryMessage;

    if (!_model.inquiryMessages) {
      _model.inquiryMessages = [];
      _model.inquiryMessages.push(inquiryMessage);
    }
    _model.recipientGroup = this.getRecepientGroup();
    _model.rate = this.rating;

    return { inquiry: _model };
  }

  getRecepientGroup() {
    if (
      this.currentUserDto?.roles.includes(
        UserDto.RoleEnum.RoleContributor.toString(),
      )
    ) {
      return Inquiry.RecipientGroupEnum.Msd;
    } else {
      return Inquiry.RecipientGroupEnum.AllContributor;
    }
  }

  sanitizeContent(content: string): string {
    return content
      .replace(/<p>\s*<\/p>/g, "") // Remove empty paragraphs
      .replace(/<p>(\s+)<\/p>/g, "") // Remove <p> with only spaces
      .replace(/<\/p><p>/g, "<br>") // Replace consecutive <p> with <br>
      .replace(/\s{2,}/g, " "); // Reduce multiple spaces to single space
  }

  submit(form: NgForm) {
    if (this.isSubmitting) {
      return;
    }

    if (!form.form.valid) {
      form.form.markAllAsTouched();
      this.isSubmitting = false;
      return;
    }

    this.isSubmitting = true;

    const _command = this.prepare();

    this.inquiryControllerService.upsertInquiryPost(_command).subscribe(
      (res) => {
        this.inquiryDto = res;

        this.id = res.id;
        this.isSubmitting = false;
        this.onSubmit.emit(true);
        this.sweetAlertService.successMessage(
          "create",
          this.tl.instant("inquiry.feedbackSuccess"),
        );
      },
      (error) => {
        this.isSubmitting = false;
        this.sweetAlertService.errorMessage("create");
      },
    );
  }

  cancel() {
    this.onCancel.emit();
  }
}
