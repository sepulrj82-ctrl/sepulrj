import {Component} from "@angular/core";
import ver from "../../../../../version.json";

@Component({
    selector: "app-footer",
    standalone: true,
    imports: [],
    templateUrl: "./footer.component.html",
    styleUrl: "./footer.component.scss",
})
export class FooterComponent {
    buildVersion: string = ver && ver.version ? ver.version : "1.0.0";
}
