import {Routes} from "@angular/router";

export default [
    {path: "", redirectTo: "list", pathMatch: "full"},
    {
        path: "list",
        loadComponent: () =>
            import("./faq-list/faq-list.component").then(
                (c) => c.FaqListComponent,
            ),
    },
    {
        path: "detail/:id",
        loadComponent: () =>
            import("./faq-detail/faq-detail.component").then(
                (c) => c.FaqDetailComponent,
            ),
    },
    {

        path: "edit",
        loadComponent: () =>
            import("./faq-edit/faq-edit.component").then(
                (c) => c.FaqEditComponent,
            ),
    },
    {
        path: "edit/:id",
        loadComponent: () =>
            import("./faq-edit/faq-edit.component").then(
                (c) => c.FaqEditComponent,
            ),
    },
] as Routes;