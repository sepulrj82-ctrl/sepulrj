import { Component, OnInit, ViewChild } from "@angular/core";
import { FormsModule, NgForm, ReactiveFormsModule } from "@angular/forms";
import {
  DatePipe,
  KeyValuePipe,
  NgClass,
  NgForOf,
  NgIf,
  NgSwitch,
  NgSwitchCase,
  TitleCasePipe,
} from "@angular/common";
import { TranslatePipe } from "@ngx-translate/core";
import {
  GetPagedPermissionQuery,
  Permission,
  PermissionControllerService,
  Role,
  RoleControllerService,
} from "../../../../../../../@services/gen";
import { SpinnerComponent } from "../../../../../@shared/spinner/spinner.component";
import { ActivatedRoute, Router } from "@angular/router";
import { SweetAlertService } from "../../../../../../../@services/sweet-alert.service";
import { AuthService } from "../../../../../../../@services/auth-service";
import { FormatAddressPipe } from "../../../../../../../core/pipe/format-address.pipe";
import { HttpClient } from "@angular/common/http";
import { BtnSpinnerComponent } from "../../../../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../../@shared/card/card-content/card-content.component";
import { CardFooterComponent } from "../../../../../@shared/card/card-footer/card-footer.component";
import { CardHeaderComponent } from "../../../../../@shared/card/card-header/card-header.component";
import {
  AngularEditorModule,
} from "@kolkov/angular-editor";
import { OtpComponent } from "../../../../../@shared/otp/otp.component";
import { TestSmsComponent } from "@views/pages/@shared/test-sms/test-sms.component";
import {BtnProcessComponent} from "../../../../../@shared/btn-process/btn-process.component";

@Component({
  selector: "app-role-access-create",
  standalone: true,
    imports: [
        ReactiveFormsModule,
        NgSwitch,
        NgIf,
        NgSwitchCase,
        NgForOf,
        TranslatePipe,
        FormsModule,
        SpinnerComponent,
        TitleCasePipe,
        KeyValuePipe,
        NgClass,
        DatePipe,
        FormatAddressPipe,
        BtnSpinnerComponent,
        CardComponent,
        CardContentComponent,
        CardFooterComponent,
        CardHeaderComponent,
        AngularEditorModule,
        OtpComponent,
        TestSmsComponent,
        BtnProcessComponent,
    ],
  templateUrl: "./roles-access-create.component.html",
  styleUrl: "./roles-access-create.component.scss",
})
export class RolesAccessCreateComponent implements OnInit {
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  @ViewChild(TestSmsComponent) testSmsModal: TestSmsComponent;

  id: number;
  role: Role;
  permissions: Permission[] = [];
  isEditMode = false;
  groupedPermissions: { [group: string]: Permission[] } = {};

  constructor(
    private roleControllerService: RoleControllerService,
    private permissionControllerService: PermissionControllerService,
    private route: ActivatedRoute,
    private sweetAlertService: SweetAlertService,
    private authService: AuthService,
    private router: Router,
    protected httpClient: HttpClient,
  ) {}

  ngOnInit(): void {
    this.initPermission();

    this.route.queryParams.subscribe((params) => {
      this.id = params["id"] ? Number(params["id"]) : null;
      if (this.id) {
        this.isEditMode = true;
        this.getData();
      } else {
        this.initData();
      }
    });
  }

  initData() {
    this.role = {
      name: "",
      permissions: new Set<Permission>(),
    } as Role;
  }

  getData() {
    this.isLoading = true;
    this.roleControllerService.getRoleByIdGet(this.id).subscribe(
      (res) => {
        this.role = {
          ...res,
          permissions: new Set(res.permissions || []),
        } as Role;
        this.isLoading = false;
      },
      (error) => {
        this.isLoading = false;
        console.error(error);
      },
    );
  }

  // Group permissions after loading
  initPermission() {
    const command: GetPagedPermissionQuery = {
      filter: null,
      pageRequest: {
        page: 0,
        size: 200,
        orders: [{ property: "id", direction: "ASC" }],
      },
    };

    this.permissionControllerService.getPagedPermissionPost(command).subscribe(
      (res) => {
        this.permissions = res?.content || [];
        this.groupPermissions();
      },
      (error) => {
        console.error(error);
      },
    );
  }

  groupPermissions() {
    this.groupedPermissions = this.permissions.reduce(
      (acc, perm) => {
        const group = perm.groupCode || "OTHER";
        acc[group] = acc[group] || [];
        acc[group].push(perm);
        return acc;
      },
      {} as { [group: string]: Permission[] },
    );
  }

  objectKeys = Object.keys;

  isGroupFullySelected(group: string): boolean {
    return this.groupedPermissions[group]?.every((p) => this.hasPermission(p));
  }

  toggleGroup(group: string, event: Event) {
    const checked = (event.target as HTMLInputElement).checked;
    this.groupedPermissions[group].forEach((perm) => {
      this.setPermission(perm, checked);
    });
  }

  setPermission(permission: Permission, allow: boolean) {
    const dummyEvent = { target: { checked: allow } };
    this.onPermissionChange(dummyEvent, permission);
  }

  prepare(): any {
    console.log(this.role);
    return {
      role: {
        ...this.role,
        // permissions should already be an array, no need to convert
        permissions: Array.from(this.role.permissions),
      },
    };
  }

  onSubmit(form: NgForm) {
    if (this.isSubmitting) return;

    if (!form.form.valid) {
      form.form.markAllAsTouched();
      return;
    }

    this.sweetAlertService.confirmAction("update").then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;
        const _command = this.prepare();

        this.roleControllerService.upsertRolePost(_command).subscribe(
          (res) => {
            this.role = {
              ...res,
              permissions: new Set(res.permissions || []),
            } as Role;
            this.isSubmitting = false;
            this.sweetAlertService.successMessage(
              this.isEditMode ? "update" : "create",
            );
            this.router.navigateByUrl(
              `/admin/setting/rolesAccess/create?id=${this.role.id}`,
            );
          },
          (error) => {
            this.isSubmitting = false;
            this.sweetAlertService.errorMessage(
              this.isEditMode ? "update" : "create",
              error?.error?.message,
            );
          },
        );
      }
    });
  }

  onBack() {
    this.router.navigateByUrl("/admin/setting/rolesAccess");
  }

  onPermissionChange(event: any, permission: Permission): void {
    if (!this.role.permissions) {
      this.role.permissions = new Set<Permission>();
    }

    if (event.target.checked) {
      this.role.permissions.add(permission);
    } else {
      const updated = new Set<Permission>();
      for (const p of this.role.permissions) {
        if (p.name !== permission.name) {
          updated.add(p);
        }
      }
      this.role.permissions = updated;
    }

    console.log(this.role.permissions);
  }

  hasPermission(permission: Permission): boolean {
    return (
      !!this.role.permissions &&
      Array.from(this.role.permissions).some((p) => p.name === permission.name)
    );
  }

  trackByName(index: number, item: Permission): string {
    return item.name;
  }
}
