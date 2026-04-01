import { Injectable } from "@angular/core";
import {
  ProfileCompletionTaskDto,
  UserControllerService,
} from "./gen";
import { Observable, of } from "rxjs";
import { catchError, map } from "rxjs/operators";

@Injectable({
  providedIn: "root",
})
export class ProfileCompletionService {
  constructor(private userControllerService: UserControllerService) {}

  /**
   * Check if profile completion is required for a user
   * @param militaryNo - The user ID to check
   * @returns Observable<boolean> - true if profile is incomplete, false otherwise
   */
  isProfileIncomplete(militaryNo: string): Observable<boolean> {
    return this.userControllerService.getProfileCompletionTaskGet(militaryNo).pipe(
      map((task: ProfileCompletionTaskDto) => {
        if (!task) {
          return false;
        }

        return (
          task.processStatus !== ProfileCompletionTaskDto.ProcessStatusEnum.Completed
        );
      }),
      catchError((error) => {
        console.error("Error checking profile completion status:", error);
        return of(false); // Don't show modal if there's an error
      }),
    );
  }

}
