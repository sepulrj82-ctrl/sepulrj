import { Routes } from "@angular/router";
import { AnnouncementUserListComponent } from "./announcement-user-list/announcement-user-list.component";

export default [
  { path: "", redirectTo: "announcement", pathMatch: "full" },
  {
    path: "",
    loadComponent: () =>
      import("./announcement-user-list/announcement-user-list.component").then(
        (c) => c.AnnouncementUserListComponent,
      ),
  },
] as Routes;
