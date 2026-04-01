import { Routes } from "@angular/router";

export default [
  { path: "", redirectTo: "general", pathMatch: "full" },
  {
    path: "",
    loadComponent: () =>
      import("./setting.component").then((c) => c.SettingComponent),
    children: [
      { path: "", redirectTo: "general", pathMatch: "full" },
      {
        path: "general",
        loadComponent: () =>
          import("./general/general.component").then((c) => c.GeneralComponent),
      },
      {
        path: "public-holiday",
        children: [
          {
            path: "",
            loadComponent: () =>
              import(
                "./public-holiday/public-holiday-list/public-holiday-list.component"
              ).then((c) => c.PublicHolidayListComponent),
          },
          {
            path: "create",
            loadComponent: () =>
              import(
                "./public-holiday/public-holiday-edit/public-holiday-edit.component"
              ).then((c) => c.PublicHolidayEditComponent),
          },
        ],
      },
      {
        path: "poi",
        children: [
          {
            path: "",
            loadComponent: () =>
              import(
                "./point-of-interest/point-of-interest-list/point-of-interest-list.component"
              ).then((c) => c.PointOfInterestListComponent),
          },
          {
            path: "create",
            loadComponent: () =>
              import(
                "./point-of-interest/point-of-interest-create/point-of-interest-create.component"
              ).then((c) => c.PointOfInterestCreateComponent),
          },
        ],
      },
      {
        path: "emailConfig",
        children: [
          {
            path: "",
            loadComponent: () =>
              import(
                "./email-template/email-template-config-list/email-template-config-list.component"
              ).then((c) => c.EmailTemplateConfigListComponent),
          },
          {
            path: "create",
            loadComponent: () =>
              import(
                "./email-template/email-template-config-create/email-template-config-create.component"
              ).then((c) => c.EmailTemplateConfigCreateComponent),
          },
        ],
      },
      {
        path: "smsConfig",
        children: [
          {
            path: "",
            loadComponent: () =>
              import(
                "./sms-template/sms-template-config-list/sms-template-config-list.component"
              ).then((c) => c.SmsTemplateConfigListComponent),
          },
          {
            path: "create",
            loadComponent: () =>
              import(
                "./sms-template/sms-template-config-create/sms-template-config-create.component"
              ).then((c) => c.SmsTemplateConfigCreateComponent),
          },
        ],
      },
      {
        path: "messageConfig",
        children: [
          {
            path: "",
            loadComponent: () =>
              import(
                "./message-template/message-template-config-list/message-template-config-list.component"
              ).then((c) => c.MessageTemplateConfigListComponent),
          },
          {
            path: "create",
            loadComponent: () =>
              import(
                "./message-template/message-template-config-create/message-template-config-create.component"
              ).then((c) => c.MessageTemplateConfigCreateComponent),
          },
        ],
      },
      {
        path: "birthday-broadcast-config",
        children: [
          {
            path: "",
            loadComponent: () =>
              import(
                "./birthday-broadcast-edit/birthday-broadcast-config-edit/birthday-broadcast-config-edit.component"
              ).then((c) => c.BirthdayBroadcastConfigEditComponent),
          },
        ],
      },
      {
        path: "rolesAccess",
        children: [
          {
            path: "",
            loadComponent: () =>
              import(
                "./roles-access/roles-access-list/roles-access-list.component"
              ).then((c) => c.RolesAccessListComponent),
          },
          {
            path: "create",
            loadComponent: () =>
              import(
                "./roles-access/roles-access-create/roles-access-create.component"
              ).then((c) => c.RolesAccessCreateComponent),
          },
        ],
      },
      {
        path: "appointment-location",
        children: [
          {
            path: "",
            loadComponent: () =>
              import(
                "./appointment-location/appointment-location-list/appointment-location-list.component"
              ).then((c) => c.AppointmentLocationListComponent),
          },
          {
            path: "create",
            loadComponent: () =>
              import(
                "./appointment-location/appointment-location-create/appointment-location-create.component"
              ).then((c) => c.AppointmentLocationCreateComponent),
          },
        ],
      },

        {
            path: "withdrawal-sample-doc",
            children: [
                {
                    path: "",

                    loadComponent: () =>
                        import(
                            "./withdrawal-sample-doc/withdrawal-sample-list/withdrawal-sample-list.component"
                            ).then((c) => c.WithdrawalSampleListComponent),
                },
                {
                    path: "create",

                    loadComponent: () =>
                        import(
                            "./withdrawal-sample-doc/withdrawal-sample-insert/withdrawal-sample-insert.component"
                            ).then((c) => c.WithdrawalSampleInsertComponent),
                },
            ],
        },
    ],
  },
] as Routes;
