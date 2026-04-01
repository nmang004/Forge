export enum PageType {
  HOMEPAGE = "homepage",
  SERVICE_AREA_PARENT = "service_area_parent",
  SERVICE_AREA_CHILD = "service_area_child",
  SERVICE_LINE = "service_line",
  ATTORNEY_PROFILE = "attorney_profile",
  PRACTICE_AREA = "practice_area",
  LOCATION_PAGE = "location_page",
  CONTACT_PAGE = "contact_page",
  ABOUT_PAGE = "about_page",
  BLOG_POST = "blog_post",
  VIDEO_PAGE = "video_page",
  UTILITY = "utility",
  UNCLASSIFIED = "unclassified",
}

export enum ClassificationMethod {
  REGEX = "regex",
  LLM = "llm",
  MANUAL = "manual",
}

export enum Vertical {
  HOME_SERVICES = "home_services",
  LEGAL = "legal",
  UNKNOWN = "unknown",
}

export interface ClassifiedURL {
  url: string;
  pageType: PageType;
  confidence: number;
  method: ClassificationMethod;
  inheritsFrom?: string;
  pageTitle?: string;
  metaDescription?: string;
}
