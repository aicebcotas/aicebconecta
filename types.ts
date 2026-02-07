
export interface Church {
  id: string;
  name: string;
  city: string;
  state: string;
  region: string;
  address: string;
  pastor?: string;
  socials: {
    facebook?: string;
    instagram?: string;
    youtube?: string;
    website?: string;
  };
}

export type ViewState = 'landing' | 'search' | 'admin-login' | 'admin-panel';

export interface FilterOptions {
  state: string;
  region: string;
  city: string;
}

export interface SiteStats {
  visits: number;
}
