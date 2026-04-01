import { Routes } from "@angular/router";

export default [
    {
        path: "",
        loadComponent: () =>
            import("./email-setting.component").then(
                (c) => c.EmailSettingComponent,
            ),
    },
] as Routes;
