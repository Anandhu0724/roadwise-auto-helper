export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      breakdown_requests: {
        Row: {
          created_at: string
          fault_summary: string
          id: string
          latitude: number
          longitude: number
          mechanic_latitude: number | null
          mechanic_longitude: number | null
          mechanic_name: string | null
          mechanic_phone: string | null
          status: string
          updated_at: string
          user_id: string
          vehicle_id: string | null
          vehicle_label: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fault_summary?: string
          id?: string
          latitude: number
          longitude: number
          mechanic_latitude?: number | null
          mechanic_longitude?: number | null
          mechanic_name?: string | null
          mechanic_phone?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          vehicle_id?: string | null
          vehicle_label?: string
        }
        Update: {
          created_at?: string
          fault_summary?: string
          id?: string
          latitude?: number
          longitude?: number
          mechanic_latitude?: number | null
          mechanic_longitude?: number | null
          mechanic_name?: string | null
          mechanic_phone?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          vehicle_id?: string | null
          vehicle_label?: string
        }
        Relationships: [
          {
            foreignKeyName: "breakdown_requests_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      carwash_bookings: {
        Row: {
          address: string
          created_at: string
          id: string
          latitude: number
          longitude: number
          package_id: string
          price_inr: number
          scheduled_date: string
          status: string
          time_slot: string
          updated_at: string
          user_id: string
          vehicle_id: string | null
          vehicle_label: string
        }
        ComputedFields: never
        Insert: {
          address: string
          created_at?: string
          id?: string
          latitude: number
          longitude: number
          package_id: string
          price_inr?: number
          scheduled_date: string
          status?: string
          time_slot: string
          updated_at?: string
          user_id?: string
          vehicle_id?: string | null
          vehicle_label?: string
        }
        Update: {
          address?: string
          created_at?: string
          id?: string
          latitude?: number
          longitude?: number
          package_id?: string
          price_inr?: number
          scheduled_date?: string
          status?: string
          time_slot?: string
          updated_at?: string
          user_id?: string
          vehicle_id?: string | null
          vehicle_label?: string
        }
        Relationships: [
          {
            foreignKeyName: "carwash_bookings_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "wash_packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "carwash_bookings_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      diagnostic_logs: {
        Row: {
          causes: NonNullable<Json>
          cost_max_inr: number
          cost_min_inr: number
          created_at: string
          diy_checks: NonNullable<Json>
          has_photo: boolean
          id: string
          obd_code: string | null
          resolved_at: string | null
          severity: string
          summary: string
          symptoms: string
          user_id: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          causes?: NonNullable<Json>
          cost_max_inr: number
          cost_min_inr: number
          created_at?: string
          diy_checks?: NonNullable<Json>
          has_photo?: boolean
          id?: string
          obd_code?: string | null
          resolved_at?: string | null
          severity: string
          summary: string
          symptoms: string
          user_id?: string
          vehicle_id: string
        }
        Update: {
          causes?: NonNullable<Json>
          cost_max_inr?: number
          cost_min_inr?: number
          created_at?: string
          diy_checks?: NonNullable<Json>
          has_photo?: boolean
          id?: string
          obd_code?: string | null
          resolved_at?: string | null
          severity?: string
          summary?: string
          symptoms?: string
          user_id?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "diagnostic_logs_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      drives: {
        Row: {
          created_at: string
          distance_m: number
          ended_at: string
          id: string
          max_speed_kmh: number
          started_at: string
          user_id: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          distance_m: number
          ended_at: string
          id?: string
          max_speed_kmh?: number
          started_at: string
          user_id?: string
          vehicle_id: string
        }
        Update: {
          created_at?: string
          distance_m?: number
          ended_at?: string
          id?: string
          max_speed_kmh?: number
          started_at?: string
          user_id?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "drives_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          emergency_name: string
          emergency_phone: string
          full_name: string
          home_address: string
          id: string
          phone: string
          setup_completed_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emergency_name?: string
          emergency_phone?: string
          full_name?: string
          home_address?: string
          id: string
          phone?: string
          setup_completed_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          emergency_name?: string
          emergency_phone?: string
          full_name?: string
          home_address?: string
          id?: string
          phone?: string
          setup_completed_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      vehicles: {
        Row: {
          body_type: string
          created_at: string
          drive_carry_m: number
          fuel_type: string
          id: string
          insurance_expiry: string
          last_service_date: string
          last_service_odometer_km: number
          license_plate: string
          make: string
          model: string
          odometer_km: number
          paint_color: string
          puc_expiry: string | null
          transmission: string
          updated_at: string
          user_id: string
          year: number
        }
        ComputedFields: never
        Insert: {
          body_type: string
          created_at?: string
          drive_carry_m?: number
          fuel_type: string
          id?: string
          insurance_expiry: string
          last_service_date: string
          last_service_odometer_km: number
          license_plate: string
          make: string
          model: string
          odometer_km: number
          paint_color?: string
          puc_expiry?: string | null
          transmission: string
          updated_at?: string
          user_id?: string
          year: number
        }
        Update: {
          body_type?: string
          created_at?: string
          drive_carry_m?: number
          fuel_type?: string
          id?: string
          insurance_expiry?: string
          last_service_date?: string
          last_service_odometer_km?: number
          license_plate?: string
          make?: string
          model?: string
          odometer_km?: number
          paint_color?: string
          puc_expiry?: string | null
          transmission?: string
          updated_at?: string
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      wash_packages: {
        Row: {
          description: string
          duration_max_min: number | null
          duration_min: number
          id: string
          name: string
          price_inr: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          description: string
          duration_max_min?: number | null
          duration_min: number
          id: string
          name: string
          price_inr: number
          sort_order?: number
        }
        Update: {
          description?: string
          duration_max_min?: number | null
          duration_min?: number
          id?: string
          name?: string
          price_inr?: number
          sort_order?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
