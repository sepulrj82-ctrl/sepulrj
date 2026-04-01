import { Routes } from "@angular/router";

export default [
  { path: "", redirectTo: "list", pathMatch: "full" },
  {
    path: "list",
    loadComponent: () =>
      import("./broadcast-list/broadcast-list.component").then(
        (c) => c.BroadcastListComponent,
      ),
  },
  {
    path: "edit",
    loadComponent: () =>
      import("./broadcast-edit/broadcast-edit.component").then(
        (c) => c.BroadcastEditComponent,
      ),
  },
] as Routes;
