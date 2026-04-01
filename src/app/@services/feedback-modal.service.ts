import {
  ApplicationRef,
  ComponentFactoryResolver,
  Injectable,
  Injector,
} from "@angular/core";
import { FeedbackModalComponent } from "../views/pages/@shared/feedback-modal/feedback-modal.component";

@Injectable({
  providedIn: "root",
})
export class FeedbackModalService {
  constructor(
    private componentFactoryResolver: ComponentFactoryResolver,
    private appRef: ApplicationRef,
    private injector: Injector,
  ) {}

  openFeedback(id?: number): Promise<boolean | null> {
    return new Promise((resolve) => {
      const componentRef = this.componentFactoryResolver
        .resolveComponentFactory(FeedbackModalComponent)
        .create(this.injector);

      // Pass the ID to the modal component
      if (id) {
        componentRef.instance.pointOfInterestId = id;
      }

      componentRef.instance.onSubmit.subscribe((rating) => {
        this.appRef.detachView(componentRef.hostView);
        componentRef.destroy();
        resolve(true);
      });

      componentRef.instance.onCancel.subscribe(() => {
        this.appRef.detachView(componentRef.hostView);
        componentRef.destroy();
        resolve(false);
      });

      this.appRef.attachView(componentRef.hostView);
      const domElem = (componentRef.hostView as any)
        .rootNodes[0] as HTMLElement;
      document.body.appendChild(domElem);
    });
  }
}
