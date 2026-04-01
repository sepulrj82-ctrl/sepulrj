import { Routes } from "@angular/router";

export default [
  { path: "", redirectTo: "list", pathMatch: "full" },
  {
    path: "list",
    loadComponent: () =>
      import("./users-list/users-list.component").then(
        (c) => c.UsersListComponent,
      ),
  },
  {
    path: "view",
    loadComponent: () =>
      import("./users-view/users-view.component").then(
        (c) => c.UsersViewComponent,
      ),
  },
  {
    path: "create",
    loadComponent: () =>
      import("./users-edit/users-edit.component").then(
        (c) => c.UsersEditComponent,
      ),
  },
  {
    path: "edit",
    loadComponent: () =>
      import("./users-edit/users-edit.component").then(
        (c) => c.UsersEditComponent,
      ),
  },
] as Routes;
