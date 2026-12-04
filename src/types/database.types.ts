
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "account_deletion_requests": {
                  Row: {
                    "anonymized_at": string | null,"cancelled_at": string | null,"requested_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "anonymized_at"?: string | null,"cancelled_at"?: string | null,"requested_at"?: string,"user_id": string
                  }
                  Update: {
                    "anonymized_at"?: string | null,"cancelled_at"?: string | null,"requested_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "account_deletion_requests_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_audit_log": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"details": NonNullable<Json>,"id": string,"target_id": string | null,"target_type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: string,"target_id"?: string | null,"target_type": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: string,"target_id"?: string | null,"target_type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"admin_sessions": {
                  Row: {
                    "aal2_at": string | null,"created_at": string,"last_seen_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aal2_at"?: string | null,"created_at"?: string,"last_seen_at"?: string,"user_id": string
                  }
                  Update: {
                    "aal2_at"?: string | null,"created_at"?: string,"last_seen_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"consents": {
                  Row: {
                    "created_at": string,"granted_at": string,"id": string,"kind": string,"user_id": string,"version": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"granted_at"?: string,"id"?: string,"kind": string,"user_id": string,"version": string
                  }
                  Update: {
                    "created_at"?: string,"granted_at"?: string,"id"?: string,"kind"?: string,"user_id"?: string,"version"?: string
                  }
                  Relationships: [
                    
                  ]
                },"feature_flags": {
                  Row: {
                    "created_at": string,"enabled": boolean,"name": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"enabled"?: boolean,"name": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"enabled"?: boolean,"name"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"id_hashes": {
                  Row: {
                    "created_at": string,"hmac": string,"id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"hmac": string,"id"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"hmac"?: string,"id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profile_private": {
                  Row: {
                    "birthdate": string,"created_at": string,"last_login_at": string | null,"ref_source": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "birthdate": string,"created_at"?: string,"last_login_at"?: string | null,"ref_source"?: string | null,"user_id": string
                  }
                  Update: {
                    "birthdate"?: string,"created_at"?: string,"last_login_at"?: string | null,"ref_source"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string | null,"bio": string | null,"city": string | null,"created_at": string,"deleted_at": string | null,"display_name": string,"handle": string,"id": string,"is_demo": boolean,"space": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"bio"?: string | null,"city"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"display_name": string,"handle": string,"id": string,"is_demo"?: boolean,"space": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "avatar_path"?: string | null,"bio"?: string | null,"city"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"display_name"?: string,"handle"?: string,"id"?: string,"is_demo"?: boolean,"space"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rate_limits": {
                  Row: {
                    "count": number,"created_at": string,"expires_at": string,"key": string,"window_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "count"?: number,"created_at"?: string,"expires_at": string,"key": string,"window_start": string
                  }
                  Update: {
                    "count"?: number,"created_at"?: string,"expires_at"?: string,"key"?: string,"window_start"?: string
                  }
                  Relationships: [
                    
                  ]
                },"source_visits": {
                  Row: {
                    "count": number,"day": string,"source_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "count"?: number,"day": string,"source_id": string
                  }
                  Update: {
                    "count"?: number,"day"?: string,"source_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "source_visits_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "sources"
      referencedColumns: ["id"]
    }
                  ]
                },"sources": {
                  Row: {
                    "active": boolean,"created_at": string,"created_by": string | null,"id": string,"is_demo": boolean,"kind": string,"label": string,"owner_id": string | null,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_demo"?: boolean,"kind"?: string,"label": string,"owner_id"?: string | null,"slug": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_demo"?: boolean,"kind"?: string,"label"?: string,"owner_id"?: string | null,"slug"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sources_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_activity_days": {
                  Row: {
                    "created_at": string,"day": string,"is_demo": boolean,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"day": string,"is_demo"?: boolean,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"day"?: string,"is_demo"?: boolean,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_activity_days_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_roles": {
                  Row: {
                    "created_at": string,"granted_at": string,"granted_by": string | null,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"granted_at"?: string,"granted_by"?: string | null,"role"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"granted_at"?: string,"granted_by"?: string | null,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_sanctions": {
                  Row: {
                    "anonymized_at": string | null,"created_at": string,"created_by": string | null,"ends_at": string | null,"id": string,"kind": string,"lifted_at": string | null,"lifted_by": string | null,"reason": string | null,"reason_code": string,"starts_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "anonymized_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"ends_at"?: string | null,"id"?: string,"kind": string,"lifted_at"?: string | null,"lifted_by"?: string | null,"reason"?: string | null,"reason_code"?: string,"starts_at"?: string,"user_id": string
                  }
                  Update: {
                    "anonymized_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"ends_at"?: string | null,"id"?: string,"kind"?: string,"lifted_at"?: string | null,"lifted_by"?: string | null,"reason"?: string | null,"reason_code"?: string,"starts_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"verification_requests": {
                  Row: {
                    "created_at": string,"decided_at": string | null,"flagged_duplicate": boolean,"front_path": string | null,"id": string,"images_purged_at": string | null,"reason_code": string | null,"reason_note": string | null,"reviewer_id": string | null,"selfie_path": string | null,"status": string,"submitted_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"decided_at"?: string | null,"flagged_duplicate"?: boolean,"front_path"?: string | null,"id"?: string,"images_purged_at"?: string | null,"reason_code"?: string | null,"reason_note"?: string | null,"reviewer_id"?: string | null,"selfie_path"?: string | null,"status"?: string,"submitted_at"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"decided_at"?: string | null,"flagged_duplicate"?: boolean,"front_path"?: string | null,"id"?: string,"images_purged_at"?: string | null,"reason_code"?: string | null,"reason_note"?: string | null,"reviewer_id"?: string | null,"selfie_path"?: string | null,"status"?: string,"submitted_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "verification_requests_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"verifications": {
                  Row: {
                    "created_at": string,"locked": boolean,"method": string | null,"reason": string | null,"rejection_count": number,"reviewer_id": string | null,"updated_at": string,"user_id": string,"verified": boolean,"verified_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"locked"?: boolean,"method"?: string | null,"reason"?: string | null,"rejection_count"?: number,"reviewer_id"?: string | null,"updated_at"?: string,"user_id": string,"verified"?: boolean,"verified_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"locked"?: boolean,"method"?: string | null,"reason"?: string | null,"rejection_count"?: number,"reviewer_id"?: string | null,"updated_at"?: string,"user_id"?: string,"verified"?: boolean,"verified_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "verifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"waitlist_entries": {
                  Row: {
                    "consent_version": string,"created_at": string,"email": string,"id": string,"is_demo": boolean,"ref_source": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "consent_version": string,"created_at"?: string,"email": string,"id"?: string,"is_demo"?: boolean,"ref_source"?: string | null
                  }
                  Update: {
                    "consent_version"?: string,"created_at"?: string,"email"?: string,"id"?: string,"is_demo"?: boolean,"ref_source"?: string | null
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "profile_private_staff": {
                  Row: {
                    "birthdate": string | null,"created_at": string,"last_login_at": string | null,"ref_source": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                           "birthdate"?: never,"created_at"?: string | null,"last_login_at"?: string | null,"ref_source"?: string | null,"user_id"?: string | null
                         }
                        Update: {
                           "birthdate"?: never,"created_at"?: string | null,"last_login_at"?: string | null,"ref_source"?: string | null,"user_id"?: string | null
                         }
                        Relationships: [
                    
                  ]
                },"sources_public": {
                  Row: {
                    "label": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                           "label"?: string | null,"slug"?: string | null
                         }
                        Update: {
                           "label"?: string | null,"slug"?: string | null
                         }
                        Relationships: [
                    
                  ]
                },"stats_public": {
                  Row: {
                    "per_source": Json | null,"updated_at": string | null,"users": number | null,"verified": number | null,"waitlist": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"verified_public": {
                  Row: {
                    "user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                           "user_id"?: string | null
                         }
                        Update: {
                           "user_id"?: string | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "verifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "anonymize_user":
{ Args: { "p_uid": string }; Returns: undefined
                           },
"cancel_account_deletion":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"check_rate_limit":
{ Args: { "max": number,"scope": string,"subject": string,"window_sec": number }; Returns: Json
                           },
"create_source":
{ Args: { "p_kind"?: string,"p_label": string,"p_slug": string }; Returns: string
                           },
"decide_verification":
{ Args: { "p_decision": string,"p_hmac"?: string,"p_reason_code"?: string,"p_reason_note"?: string,"p_request": string }; Returns: Json
                           },
"due_account_deletions":
{ Args: { "p_limit"?: number }; Returns: string[]
                           },
"has_active_sanction":
{ Args: { "uid": string }; Returns: boolean
                           },
"has_role":
{ Args: { "r": string }; Returns: boolean
                           },
"is_active":
{ Args: { "uid": string }; Returns: boolean
                           },
"is_active_source":
{ Args: { "p_slug": string }; Returns: boolean
                           },
"is_feature_on":
{ Args: { "flag_name": string }; Returns: boolean
                           },
"is_staff":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_verified":
{ Args: { "uid": string }; Returns: boolean
                           },
"my_session_state":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"my_space":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"peek_rate_limit":
{ Args: { "max": number,"scope": string,"subject": string,"window_sec": number }; Returns: Json
                           },
"purge_rate_limits":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"record_source_visit":
{ Args: { "p_slug": string }; Returns: boolean
                           },
"request_account_deletion":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"submit_verification":
{ Args: { "p_front": string,"p_request": string,"p_selfie": string }; Returns: undefined
                           },
"touch_activity":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"touch_login":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"unlock_verification":
{ Args: { "p_reason": string,"p_user": string }; Returns: undefined
                           },
"user_age":
{ Args: { "birthdate": string }; Returns: number
                           },
"write_audit":
{ Args: { "p_action": string,"p_actor"?: string,"p_details"?: Json,"p_target_id"?: string,"p_target_type": string }; Returns: string
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
