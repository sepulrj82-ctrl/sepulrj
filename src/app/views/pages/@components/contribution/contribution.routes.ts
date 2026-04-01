import {Routes} from "@angular/router";

export default [
    {path: "", redirectTo: "", pathMatch: "full"},
    {
        path: "",
        loadComponent: () =>
            import("./contribution-main/contribution-main.component").then(
                (c) => c.ContributionMainComponent,
            ),
    },
    {
        path: "start",
        loadComponent: () =>
            import("./contribution-start/contribution-start.component").then(
                (c) => c.ContributionStartComponent,
            ),
    },
    {
        path: "submission",
        loadComponent: () =>
            import(
                "./contribution-submission/contribution-submission.component"
                ).then((c) => c.ContributionSubmissionComponent),
    },
    {
        path: "history",
        loadComponent: () =>
            import("./contribution-history/contribution-history.component").then(
                (c) => c.ContributionHistoryComponent,
            ),
    },
    {
        path: "summary",
        loadComponent: () =>
            import("./contribution-summary/contribution-summary.component").then(
                (c) => c.ContributionSummaryComponent,
            ),
    },
    {
        path: "menu",
        loadComponent: () =>
            import("./contribution-menu/contribution-menu.component").then(
                (c) => c.ContributionMenuComponent,
            ),
    },
] as Routes;
