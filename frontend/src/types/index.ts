export interface HealthResponse {
  status: string;
  model: string;
  database_path: string;
  total_events: number;
  latest_event_date?: string;
}

export interface StatsResponse {
  total_events: number;
  total_actors: number;
  total_locations: number;
  date_range: { earliest: string; latest: string };
  top_actors: Array<{ name: string; count: number }>;
  top_locations: Array<{ name: string; count: number }>;
  events_by_bucket: Array<{ bucket: string; count: number }>;
}

export interface QueryRequest {
  query: string;
  conversation_id?: string;
}

export interface ChartConfig {
  title: string;
  x_label: string;
  y_label: string;
  columns: string[];
}

export type ChartType =
  | 'line'
  | 'bar'
  | 'scatter'
  | 'dual_line'
  | 'grouped_bar'
  | 'stacked_area'
  | 'choropleth'
  | 'annotated_line'
  | 'ranked_bar'
  | 'table'
  | 'map'
  | 'network'
  | 'error';

export type DataRow = Record<string, string | number | null>;

export interface QueryResponse {
  query: string;
  sql_generated: string;
  chart_type: ChartType;
  chart_config: ChartConfig;
  data: DataRow[];
  error?: string | null;
  response_time_ms: number;
  model_used?: string;
  tokens_generated?: number | null;
}

export interface PinRequest {
  title: string;
  sql_query: string;
  chart_type: ChartType;
  chart_config: ChartConfig;
}

export interface PinnedChart {
  id: number;
  title: string;
  sql_query: string;
  chart_type: ChartType;
  chart_config: ChartConfig;
  pinned_at: string;
  data: DataRow[];
  error?: string;
}

export type Page = 'query' | 'stats' | 'dashboard' | 'map' | 'network' | 'history' | 'settings';
