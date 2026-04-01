import { Pipe, PipeTransform } from "@angular/core";

@Pipe({
  standalone: true,
  name: "formatAddress",
})
export class FormatAddressPipe implements PipeTransform {
  transform(userProfile: any): string {
    if (!userProfile) {
      return ""; // Return empty string if userProfile is null/undefined
    }

    const addressParts = [
      userProfile.addressFirstLine,
      // userProfile.addressSecondaryLine,
      userProfile.postcode,
      userProfile.stateName,
      userProfile.countryName,
    ];

    // Filter out null/undefined/empty values and join with a comma
    return addressParts.filter((part) => part).join(", ");
  }
}
