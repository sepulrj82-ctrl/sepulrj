import { Routes } from "@angular/router";

export default [
  { path: "", redirectTo: "list", pathMatch: "full" },
  {
    path: "list",
    loadComponent: () =>
      import(
        "@views/pages/@components/admin/chatbot-faq/chatbot-faq-list/chatbot-faq-list.component"
      ).then((c) => c.ChatbotFaqListComponent),
  },
  {
    path: "edit",
    loadComponent: () =>
      import(
        "@views/pages/@components/admin/chatbot-faq/chatbot-faq-edit/chatbot-faq-edit.component"
      ).then((c) => c.ChatbotFaqEditComponent),
  },
] as Routes;
