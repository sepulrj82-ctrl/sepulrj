import { Routes } from "@angular/router";

export default [
    {
        path: "",
        loadComponent: () =>
            import("./whatsapp-setting.component").then(
                (c) => c.WhatsappSettingComponent,
            ),
    },
] as Routes;
