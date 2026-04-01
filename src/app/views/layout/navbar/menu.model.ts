import { UserDto } from "../../../@services/gen";
import RoleEnum = UserDto.RoleEnum;

export interface MenuItem {
  label?: string;
  icon?: string;
  link?: string;
  subMenus?: SubMenus[];
  isMegaMenu?: boolean;
  external?: boolean;
  roles?: RoleEnum[];
  translate?: string;
  requiresRootUser?: boolean;
}

export interface SubMenus {
  subMenuItems?: SubMenuItems[];
}

export interface SubMenuItems {
  label?: string;
  link?: string;
  fragment?: string;
  isTitle?: boolean;
  badge?: Badge;
  external?: boolean;
  roles?: RoleEnum[];
  translate?: string;
  subMenus?: SubMenus[];
}

export interface Badge {
  variant?: string;
  text?: string;
}