// src/app/views/layout/sidebar/sidebar.component.ts

import {
  Component,
  EventEmitter,
  HostBinding,
  Input,
  Output,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterLink, RouterLinkActive } from "@angular/router";
import { MenuItem, SubMenuItems } from "@views/layout/navbar/menu.model";
import { TranslatePipe } from "@ngx-translate/core";

// adjust the import path to your actual menu.model.ts

type MenuItemWithState = MenuItem & { open?: boolean };

@Component({
  selector: "app-sidebar",
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: "./sidebar.component.html",
  styleUrls: ["./sidebar.component.scss"],
})
export class SidebarComponent {
  /** Mobile drawer (from BaseComponent) */
  @Input() open = false;

  /** Filtered menu coming from parent (already role-checked) */
  @Input() set menuItems(value: MenuItem[] | null) {
    // copy + add open state so we don't mutate original MENU
    this.items = (value ?? []).map((m) => ({ ...m, open: false }));
  }

  /** called when a link is clicked (mobile: close drawer) */
  @Output() linkClick = new EventEmitter<void>();

  /** .open class for mobile drawer */
  @HostBinding("class.open") get isOpen() {
    return this.open;
  }

  /** desktop collapse state (rail vs full sidebar) */
  @HostBinding("class.collapsed") collapsed = false;

  items: MenuItemWithState[] = [];

  // ---------------- actions ----------------

  toggleCollapse() {
    this.collapsed = !this.collapsed;
  }

  onLinkClick() {
    this.linkClick.emit();
  }

  /** top-level click */
  onTopItemClick(item: MenuItemWithState, event: MouseEvent) {
    // has submenu -> toggle accordion
    if (item.subMenus && item.subMenus.length) {
      item.open = !item.open;
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    // leaf menu with link
    if (item.link && !item.external) {
      // internal route: RouterLink will handle navigation
      this.onLinkClick();
      return;
    }

    if (item.link && item.external) {
      // external link -> let browser handle, just close on mobile
      this.onLinkClick();
      return;
    }

    // no link, just prevent weird navigation
    event.preventDefault();
  }

  /** submenu item click */
  onChildClick(child: SubMenuItems, event: MouseEvent) {
    if (child.isTitle) {
      event.preventDefault();
      return;
    }

    // internal vs external handled in template; just close drawer on mobile
    this.onLinkClick();
  }
}
