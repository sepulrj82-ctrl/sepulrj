import { Routes } from "@angular/router";

export default [
  { path: "", redirectTo: "list", pathMatch: "full" },
  {
    path: "list",
    loadComponent: () =>
      import(
        "@views/pages/@components/admin/eappointment/eappointment-list/eappointment-list.component"
      ).then((c) => c.EappointmentListComponent),
  },
  {
    path: "edit",
    loadComponent: () =>
      import(
        "@views/pages/@components/admin/eappointment/eappointment-edit/eappointment-edit.component"
      ).then((c) => c.EappointmentEditComponent),
  },
] as Routes;
