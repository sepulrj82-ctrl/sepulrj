import { Routes } from '@angular/router';

export default [
  {
    path: '',
    loadComponent: () =>
      import('./profile-completion-list.component').then(
        (c) => c.ProfileCompletionListComponent
      ),
  },
] as Routes;
