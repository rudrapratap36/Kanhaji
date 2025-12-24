
export type EditorMode = 'logo' | 'poster' | 'image' | 'video' | 'pdf';

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'user';
  plan_id: number;
  plan_name?: string;
}

export interface Usage {
  images_used: number;
  videos_used: number;
  ai_used: number;
  exports_used: number;
}

export interface Limits {
  images_limit: number;
  videos_limit: number;
  ai_limit: number;
  export_limit: number;
}

export interface DesignState {
  id?: string;
  name: string;
  mode: EditorMode;
  canvasJson: string;
}
