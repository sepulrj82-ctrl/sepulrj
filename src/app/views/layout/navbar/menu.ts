import { MenuItem } from "./menu.model";
import { UserDto } from "../../../@services/gen";
import RoleEnum = UserDto.RoleEnum;
import {translate} from "@angular/localize/tools";

export const ADMIN_MENU: MenuItem[] = [
  {
    icon: "bx bx-home-alt-2",
    translate: "common.menu.admin.dashboard",
    link: "/admin/dashboard",
    roles: [RoleEnum.RoleAdmin],
  },
  {
    icon: "bx bx-group",
    translate: "common.menu.admin.userManagement",
    roles: [RoleEnum.RoleAdmin],
    subMenus: [
      {
        subMenuItems: [
          {
            translate: "common.menu.admin.contributor",
            link: "/admin/contributors",
          },
          {
            translate: "common.menu.admin.user",
            link: "/admin/users",
          },
        ],
      },
    ],
  },
  {
    icon: "bx bx-box",
    translate: "common.menu.admin.application",
    roles: [RoleEnum.RoleAdmin],
    subMenus: [
      {
        subMenuItems: [
          {
            translate: "common.menu.admin.withdrawal",
            link: "/admin/withdrawal",
          },
          {
            translate: "common.menu.admin.contribution",
            link: "/admin/contribution",
          },
        ],
      },
    ],
  },
  {
    icon: "bx bx-message-dots",
    link: "/admin/inquiry/inbox",
    translate: "common.menu.admin.feedback",
    roles: [RoleEnum.RoleAdmin],
  },
  {
    icon: "bx bx-book-content",
    translate: "common.menu.admin.cms",
    roles: [RoleEnum.RoleAdmin],
    subMenus: [
      {
        subMenuItems: [
          {
            translate: "common.menu.admin.eAppointment",
            link: "/admin/eappointment",
            roles: [RoleEnum.RoleAdmin],
          },
          {
            translate: "common.menu.admin.eInvitation",
            link: "/admin/einvitation",
            roles: [RoleEnum.RoleAdmin],
            subMenus: [
              {
                subMenuItems: [
                  {
                    translate: "common.menu.admin.eInvitationList",
                    link: "/admin/einvitation",
                  },
                  {
                    translate: "common.menu.admin.organizer",
                    link: "/admin/organizer",
                  },
                ],
              },
            ],
          },
          {
            link: "/admin/announcement",
            translate: "common.menu.admin.announcement",
          },
          {
            link: "/admin/banner-management",
            translate: "common.menu.admin.bannerManagement",
          },
          {
            translate: "common.menu.admin.benefitProgram",
            subMenus: [
              {
                subMenuItems: [
                  {
                    link: "/admin/benefit-program",
                    translate: "common.menu.admin.benefitProgramList",
                  },
                  {
                    link: "/admin/benefit-category",
                    translate: "common.menu.admin.benefitCategory",
                  },
                  {
                    link: "/admin/benefit-vendor",
                    translate: "common.menu.admin.benefitVendor",
                  },
                ],
              },
            ],
          },
          {
            link: "/admin/broadcast",
            translate: "common.menu.admin.broadcast",
            roles: [RoleEnum.RoleAdmin],
          },
            {
                translate: "common.menu.admin.contactUs",
                subMenus: [
                    {
                        subMenuItems: [
                            {
                                link: "/admin/contact-us/email",
                                translate: "common.menu.admin.email",
                            },
                            {
                                link: "/admin/contact-us/whatsapp",
                                translate: "common.menu.admin.whatsapp",
                            },
                            {
                                link: "/admin/contact-us/location/list",
                                translate: "common.menu.admin.location",
                            },
                            {
                                link: "/admin/contact-us/social-link/list",
                                translate: "common.menu.admin.socialLink",
                            }
                        ]
                    }
                ]
            },
          {
            link: "/admin/faq",
            translate: "common.menu.admin.faq",
          },
          {
            link: "/admin/chatbot-faq",
            translate: "common.menu.admin.chatbotFaq",
          },
        ],
      },
    ],
  },
  {
    icon: "bx bx-history",
    translate: "common.menu.admin.logs",
    roles: [RoleEnum.RoleAdmin],
    subMenus: [
      {
        subMenuItems: [
          {
            link: "/admin/user-activities",
            translate: "common.menu.admin.userActivities",
          },
          {
            link: "/admin/sms-logs",
            translate: "common.menu.admin.smsLogs",
          },
          {
            link: "/admin/email-logs",
            translate: "admin.emailLogs.list.title",
          },
          {
            link: "/admin/consent-tracking-log",
            translate: "common.menu.admin.consentLogs",
          },
          {
            link: "/admin/profile-completion",
            translate: "common.menu.admin.profileCompletion",
          },
        ],
      },
    ],
  },
  {
    icon: "bx bx-cog",
    translate: "common.menu.admin.setting",
    roles: [RoleEnum.RoleAdmin],
    subMenus: [
      {
        subMenuItems: [
          {
            link: "/admin/setting/general",
            translate: "common.menu.admin.general",
          },
          {
            link: "/admin/setting/poi",
            translate: "common.menu.admin.poi",
          },
          {
            link: "/admin/setting/public-holiday",
            translate: "common.menu.admin.publicHoliday",
          },
          {
            link: "/admin/setting/emailConfig",
            translate: "common.menu.admin.emailTemplate",
          },
          {
            link: "/admin/setting/smsConfig",
            translate: "common.menu.admin.smsTemplate",
          },
          {
            link: "/admin/setting/messageConfig",
            translate: "common.menu.admin.messageTemplate",
          },
          {
            link: "/admin/setting/rolesAccess",
            translate: "common.menu.admin.roleAccess",
          },
          {
            link: "/admin/setting/appointment-location",
            translate: "common.menu.admin.appointmentConfig",
          },
          {
            link: "/admin/setting/birthday-broadcast-config",
            translate: "common.menu.admin.broadcastBirthdaySetting",
          },
            {
                link: "/admin/setting/withdrawal-sample-doc",
                translate: "common.menu.admin.withdrawalsampledocument", // Or use a translation key like "common.menu.admin.withdrawalSampleDoc"
            },
        ],
      },
    ],
  },
];

export const CONTRIBUTOR_MENU: MenuItem[] = [
  {
    translate: "common.menu.main",
    link: "/dashboard",
    roles: [RoleEnum.RoleContributor],
  },
  {
    translate: "common.menu.withdrawal.mainMenuTitle",
    link: "/withdrawal2/menu",
    roles: [RoleEnum.RoleContributor],
  },
  {
    translate: "common.menu.contribution.mainMenuTitle",
    link: "/contribution/menu",
    roles: [RoleEnum.RoleContributor],
  },
  {
    link: "unit-trust",
    translate: "common.menu.unitTrust",
    roles: [RoleEnum.RoleContributor],
  },
  {
    link: "/announcement",
    translate: "common.menu.announcement",
    roles: [RoleEnum.RoleContributor],
  },
  {
    translate: "common.menu.contactUs",
    roles: [RoleEnum.RoleContributor],
    subMenus: [
      {
        subMenuItems: [
          {
            link: "/contact-us",
            translate: "common.menu.contactUs",
          },
          {
            external: true,
            link: "https://www.ltat.gov.my/members/f-a-q",
            translate: "common.menu.faq.webFaq",
          },
          {
            link: "/contact-us",
            fragment: "faqSection",
            translate: "common.menu.faq.systemFaq",
          },
        ],
      },
    ],
  },
  {
    link: "/statement-report",
    translate: "common.menu.report",
    roles: [RoleEnum.RoleContributor],
  },
];

export const MENU: MenuItem[] = [...ADMIN_MENU, ...CONTRIBUTOR_MENU];