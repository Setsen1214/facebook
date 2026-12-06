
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
                },"article_corrections": {
                  Row: {
                    "article_id": string,"before_hash": string,"corrected_at": string,"created_at": string,"editor_id": string,"id": string,"summary": string
                  }
                  ComputedFields: never
                  Insert: {
                    "article_id": string,"before_hash": string,"corrected_at"?: string,"created_at"?: string,"editor_id": string,"id"?: string,"summary": string
                  }
                  Update: {
                    "article_id"?: string,"before_hash"?: string,"corrected_at"?: string,"created_at"?: string,"editor_id"?: string,"id"?: string,"summary"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "article_corrections_article_id_fkey"
      columns: ["article_id"]
isOneToOne: false
      referencedRelation: "articles"
      referencedColumns: ["id"]
    }
                  ]
                },"article_sources": {
                  Row: {
                    "article_id": string,"created_at": string,"id": string,"label": string,"position": number,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "article_id": string,"created_at"?: string,"id"?: string,"label": string,"position"?: number,"url": string
                  }
                  Update: {
                    "article_id"?: string,"created_at"?: string,"id"?: string,"label"?: string,"position"?: number,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "article_sources_article_id_fkey"
      columns: ["article_id"]
isOneToOne: false
      referencedRelation: "articles"
      referencedColumns: ["id"]
    }
                  ]
                },"articles": {
                  Row: {
                    "author_id": string,"author_name": string,"body": string,"created_at": string,"id": string,"is_demo": boolean,"moderation_reason": string | null,"outlet_id": string,"published_at": string,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"author_name": string,"body": string,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"moderation_reason"?: string | null,"outlet_id": string,"published_at"?: string,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string,"author_name"?: string,"body"?: string,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"moderation_reason"?: string | null,"outlet_id"?: string,"published_at"?: string,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "articles_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "articles_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    }
                  ]
                },"blocks": {
                  Row: {
                    "blocked_id": string,"blocker_id": string,"created_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_id": string,"blocker_id"?: string,"created_at"?: string
                  }
                  Update: {
                    "blocked_id"?: string,"blocker_id"?: string,"created_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "blocks_blocked_id_fkey"
      columns: ["blocked_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blocks_blocker_id_fkey"
      columns: ["blocker_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"business_products": {
                  Row: {
                    "business_id": string,"created_at": string,"description": string | null,"id": string,"image_path": string | null,"is_demo": boolean,"name": string,"price_mnt": number
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"description"?: string | null,"id"?: string,"image_path"?: string | null,"is_demo"?: boolean,"name": string,"price_mnt": number
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"description"?: string | null,"id"?: string,"image_path"?: string | null,"is_demo"?: boolean,"name"?: string,"price_mnt"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "business_products_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"businesses": {
                  Row: {
                    "avatar_path": string | null,"bio": string | null,"category_id": string,"city": string | null,"contact_kind": string,"contact_value": string | null,"created_at": string,"id": string,"is_demo": boolean,"moderation_reason": string | null,"name": string,"owner_id": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"bio"?: string | null,"category_id": string,"city"?: string | null,"contact_kind"?: string,"contact_value"?: string | null,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"moderation_reason"?: string | null,"name": string,"owner_id"?: string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "avatar_path"?: string | null,"bio"?: string | null,"category_id"?: string,"city"?: string | null,"contact_kind"?: string,"contact_value"?: string | null,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"moderation_reason"?: string | null,"name"?: string,"owner_id"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "businesses_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "businesses_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"categories": {
                  Row: {
                    "active": boolean,"created_at": string,"id": string,"kind": string,"name_mn": string,"slug": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"kind": string,"name_mn": string,"slug": string,"sort"?: number
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"kind"?: string,"name_mn"?: string,"slug"?: string,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"comments": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"id": string,"is_demo": boolean,"like_count": number,"moderation_reason": string | null,"parent_id": string | null,"post_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"body": string,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"like_count"?: number,"moderation_reason"?: string | null,"parent_id"?: string | null,"post_id": string,"status"?: string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"like_count"?: number,"moderation_reason"?: string | null,"parent_id"?: string | null,"post_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "comments_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    }
                  ]
                },"consent_versions": {
                  Row: {
                    "kind": string,"updated_at": string,"version": string
                  }
                  ComputedFields: never
                  Insert: {
                    "kind": string,"updated_at"?: string,"version": string
                  }
                  Update: {
                    "kind"?: string,"updated_at"?: string,"version"?: string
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
                },"context_notes": {
                  Row: {
                    "article_id": string,"author_id": string,"body": string,"created_at": string,"id": string,"is_demo": boolean,"moderation_reason": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "article_id": string,"author_id"?: string,"body": string,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"moderation_reason"?: string | null,"status"?: string
                  }
                  Update: {
                    "article_id"?: string,"author_id"?: string,"body"?: string,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"moderation_reason"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "context_notes_article_id_fkey"
      columns: ["article_id"]
isOneToOne: false
      referencedRelation: "articles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "context_notes_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"conversations": {
                  Row: {
                    "created_at": string,"created_by": string,"id": string,"is_demo": boolean,"kind": string,"last_message_at": string | null,"teen_closed_at": string | null,"user_hi": string,"user_lo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by": string,"id"?: string,"is_demo"?: boolean,"kind"?: string,"last_message_at"?: string | null,"teen_closed_at"?: string | null,"user_hi": string,"user_lo": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"id"?: string,"is_demo"?: boolean,"kind"?: string,"last_message_at"?: string | null,"teen_closed_at"?: string | null,"user_hi"?: string,"user_lo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversations_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversations_user_hi_fkey"
      columns: ["user_hi"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversations_user_lo_fkey"
      columns: ["user_lo"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"deals": {
                  Row: {
                    "buyer_confirmed_at": string | null,"buyer_id": string,"completed_at": string | null,"conversation_id": string | null,"created_at": string,"id": string,"listing_id": string,"seller_confirmed_at": string | null,"seller_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "buyer_confirmed_at"?: string | null,"buyer_id": string,"completed_at"?: string | null,"conversation_id"?: string | null,"created_at"?: string,"id"?: string,"listing_id": string,"seller_confirmed_at"?: string | null,"seller_id": string
                  }
                  Update: {
                    "buyer_confirmed_at"?: string | null,"buyer_id"?: string,"completed_at"?: string | null,"conversation_id"?: string | null,"created_at"?: string,"id"?: string,"listing_id"?: string,"seller_confirmed_at"?: string | null,"seller_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "deals_buyer_id_fkey"
      columns: ["buyer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "deals_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "deals_listing_id_fkey"
      columns: ["listing_id"]
isOneToOne: false
      referencedRelation: "listings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "deals_seller_id_fkey"
      columns: ["seller_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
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
                },"follows": {
                  Row: {
                    "created_at": string,"followee_id": string,"follower_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"followee_id": string,"follower_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"followee_id"?: string,"follower_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "follows_followee_id_fkey"
      columns: ["followee_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "follows_follower_id_fkey"
      columns: ["follower_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"hashtags": {
                  Row: {
                    "created_at": string,"id": string,"tag": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"tag": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"tag"?: string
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
                },"invite_links": {
                  Row: {
                    "code": string,"created_at": string,"id": string,"is_demo": boolean,"owner_id": string,"source_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"owner_id": string,"source_id": string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"owner_id"?: string,"source_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invite_links_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invite_links_source_id_fkey"
      columns: ["source_id"]
isOneToOne: true
      referencedRelation: "sources"
      referencedColumns: ["id"]
    }
                  ]
                },"likes": {
                  Row: {
                    "created_at": string,"target_id": string,"target_type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"target_id": string,"target_type": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"target_id"?: string,"target_type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "likes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"listing_images": {
                  Row: {
                    "created_at": string,"id": string,"listing_id": string,"path": string,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"listing_id": string,"path": string,"position": number
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"listing_id"?: string,"path"?: string,"position"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "listing_images_listing_id_fkey"
      columns: ["listing_id"]
isOneToOne: false
      referencedRelation: "listings"
      referencedColumns: ["id"]
    }
                  ]
                },"listings": {
                  Row: {
                    "category_id": string,"city": string,"condition": string,"created_at": string,"description": string | null,"id": string,"is_demo": boolean,"moderation_reason": string | null,"price_mnt": number,"seller_id": string,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": string,"city": string,"condition": string,"created_at"?: string,"description"?: string | null,"id"?: string,"is_demo"?: boolean,"moderation_reason"?: string | null,"price_mnt": number,"seller_id"?: string,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "category_id"?: string,"city"?: string,"condition"?: string,"created_at"?: string,"description"?: string | null,"id"?: string,"is_demo"?: boolean,"moderation_reason"?: string | null,"price_mnt"?: number,"seller_id"?: string,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "listings_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "listings_seller_id_fkey"
      columns: ["seller_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "body": string | null,"conversation_id": string,"created_at": string,"deleted_at": string | null,"id": string,"image_path": string | null,"is_demo": boolean,"read_at": string | null,"sender_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"conversation_id": string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"image_path"?: string | null,"is_demo"?: boolean,"read_at"?: string | null,"sender_id"?: string
                  }
                  Update: {
                    "body"?: string | null,"conversation_id"?: string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"image_path"?: string | null,"is_demo"?: boolean,"read_at"?: string | null,"sender_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"metrics_daily": {
                  Row: {
                    "active_users": number,"active_week": number,"d1_eligible": number,"d1_return": number | null,"d1_returned": number,"d7_eligible": number,"d7_return": number | null,"d7_returned": number,"day": string,"open_reports": number,"posts": number,"posts_week": number,"refreshed_at": string,"signups": number,"verified": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active_users"?: number,"active_week"?: number,"d1_eligible"?: number,"d1_return"?: never,"d1_returned"?: number,"d7_eligible"?: number,"d7_return"?: never,"d7_returned"?: number,"day": string,"open_reports"?: number,"posts"?: number,"posts_week"?: number,"refreshed_at"?: string,"signups"?: number,"verified"?: number
                  }
                  Update: {
                    "active_users"?: number,"active_week"?: number,"d1_eligible"?: number,"d1_return"?: never,"d1_returned"?: number,"d7_eligible"?: number,"d7_return"?: never,"d7_returned"?: number,"day"?: string,"open_reports"?: number,"posts"?: number,"posts_week"?: number,"refreshed_at"?: string,"signups"?: number,"verified"?: number
                  }
                  Relationships: [
                    
                  ]
                },"moderation_actions": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"id": string,"reason": string,"report_id": string | null,"target_id": string,"target_type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"id"?: string,"reason": string,"report_id"?: string | null,"target_id": string,"target_type": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"id"?: string,"reason"?: string,"report_id"?: string | null,"target_id"?: string,"target_type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "moderation_actions_report_id_fkey"
      columns: ["report_id"]
isOneToOne: false
      referencedRelation: "reports"
      referencedColumns: ["id"]
    }
                  ]
                },"mutes": {
                  Row: {
                    "created_at": string,"muted_id": string,"muter_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"muted_id": string,"muter_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"muted_id"?: string,"muter_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mutes_muted_id_fkey"
      columns: ["muted_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mutes_muter_id_fkey"
      columns: ["muter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"note_rater_clusters": {
                  Row: {
                    "cluster": number,"computed_at": string,"rater_id": string,"ratings_count": number
                  }
                  ComputedFields: never
                  Insert: {
                    "cluster": number,"computed_at"?: string,"rater_id": string,"ratings_count": number
                  }
                  Update: {
                    "cluster"?: number,"computed_at"?: string,"rater_id"?: string,"ratings_count"?: number
                  }
                  Relationships: [
                    
                  ]
                },"note_ratings": {
                  Row: {
                    "created_at": string,"helpful": boolean,"id": string,"note_id": string,"rater_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"helpful": boolean,"id"?: string,"note_id": string,"rater_id"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"helpful"?: boolean,"id"?: string,"note_id"?: string,"rater_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "note_ratings_note_id_fkey"
      columns: ["note_id"]
isOneToOne: false
      referencedRelation: "context_notes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "note_ratings_rater_id_fkey"
      columns: ["rater_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "actor_id": string | null,"created_at": string,"id": string,"read_at": string | null,"target_id": string | null,"target_type": string | null,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"created_at"?: string,"id"?: string,"read_at"?: string | null,"target_id"?: string | null,"target_type"?: string | null,"type": string,"user_id": string
                  }
                  Update: {
                    "actor_id"?: string | null,"created_at"?: string,"id"?: string,"read_at"?: string | null,"target_id"?: string | null,"target_type"?: string | null,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"outlet_follows": {
                  Row: {
                    "created_at": string,"id": string,"outlet_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"outlet_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"outlet_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "outlet_follows_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outlet_follows_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"outlet_members": {
                  Row: {
                    "created_at": string,"id": string,"outlet_id": string,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"outlet_id": string,"role": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"outlet_id"?: string,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "outlet_members_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outlet_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"outlets": {
                  Row: {
                    "applicant_id": string,"cert_path": string | null,"created_at": string,"decided_at": string | null,"decided_by": string | null,"decision_reason": string | null,"description": string,"id": string,"is_demo": boolean,"name": string,"slug": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "applicant_id"?: string,"cert_path"?: string | null,"created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_reason"?: string | null,"description": string,"id"?: string,"is_demo"?: boolean,"name": string,"slug": string,"status"?: string
                  }
                  Update: {
                    "applicant_id"?: string,"cert_path"?: string | null,"created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_reason"?: string | null,"description"?: string,"id"?: string,"is_demo"?: boolean,"name"?: string,"slug"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "outlets_applicant_id_fkey"
      columns: ["applicant_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"parent_links": {
                  Row: {
                    "approved_at": string | null,"birthdate_attested": boolean,"created_at": string,"decided_at": string | null,"expires_at": string,"id": string,"is_demo": boolean,"parent_email_hash": string | null,"parent_id": string | null,"revoke_reason": string | null,"status": string,"teen_id": string,"token_hash": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_at"?: string | null,"birthdate_attested"?: boolean,"created_at"?: string,"decided_at"?: string | null,"expires_at"?: string,"id"?: string,"is_demo"?: boolean,"parent_email_hash"?: string | null,"parent_id"?: string | null,"revoke_reason"?: string | null,"status"?: string,"teen_id": string,"token_hash"?: string | null
                  }
                  Update: {
                    "approved_at"?: string | null,"birthdate_attested"?: boolean,"created_at"?: string,"decided_at"?: string | null,"expires_at"?: string,"id"?: string,"is_demo"?: boolean,"parent_email_hash"?: string | null,"parent_id"?: string | null,"revoke_reason"?: string | null,"status"?: string,"teen_id"?: string,"token_hash"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "parent_links_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "parent_links_teen_id_fkey"
      columns: ["teen_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"post_hashtags": {
                  Row: {
                    "post_id": string,"tag_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "post_id": string,"tag_id": string
                  }
                  Update: {
                    "post_id"?: string,"tag_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_hashtags_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_hashtags_tag_id_fkey"
      columns: ["tag_id"]
isOneToOne: false
      referencedRelation: "hashtags"
      referencedColumns: ["id"]
    }
                  ]
                },"post_images": {
                  Row: {
                    "created_at": string,"id": string,"path": string,"position": number,"post_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"path": string,"position": number,"post_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"path"?: string,"position"?: number,"post_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_images_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    }
                  ]
                },"posts": {
                  Row: {
                    "author_id": string,"body": string,"business_id": string | null,"comment_count": number,"created_at": string,"edited_at": string | null,"id": string,"is_demo": boolean,"kind": string,"like_count": number,"moderation_reason": string | null,"repost_of": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"body"?: string,"business_id"?: string | null,"comment_count"?: number,"created_at"?: string,"edited_at"?: string | null,"id"?: string,"is_demo"?: boolean,"kind"?: string,"like_count"?: number,"moderation_reason"?: string | null,"repost_of"?: string | null,"status"?: string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"business_id"?: string | null,"comment_count"?: number,"created_at"?: string,"edited_at"?: string | null,"id"?: string,"is_demo"?: boolean,"kind"?: string,"like_count"?: number,"moderation_reason"?: string | null,"repost_of"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "posts_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "posts_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "posts_repost_of_fkey"
      columns: ["repost_of"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    }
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
                },"reports": {
                  Row: {
                    "created_at": string,"decided_at": string | null,"decided_by": string | null,"decision_reason": string | null,"id": string,"is_demo": boolean,"note": string | null,"priority": string,"reason": string,"reporter_id": string,"snapshot": Json | null,"status": string,"target_id": string,"target_type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_reason"?: string | null,"id"?: string,"is_demo"?: boolean,"note"?: string | null,"priority"?: string,"reason": string,"reporter_id"?: string,"snapshot"?: Json | null,"status"?: string,"target_id": string,"target_type": string
                  }
                  Update: {
                    "created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_reason"?: string | null,"id"?: string,"is_demo"?: boolean,"note"?: string | null,"priority"?: string,"reason"?: string,"reporter_id"?: string,"snapshot"?: Json | null,"status"?: string,"target_id"?: string,"target_type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reviews": {
                  Row: {
                    "author_id": string,"body": string | null,"created_at": string,"deal_id": string,"id": string,"is_demo": boolean,"stars": number,"subject_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"body"?: string | null,"created_at"?: string,"deal_id": string,"id"?: string,"is_demo"?: boolean,"stars": number,"subject_id": string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string | null,"created_at"?: string,"deal_id"?: string,"id"?: string,"is_demo"?: boolean,"stars"?: number,"subject_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_deal_id_fkey"
      columns: ["deal_id"]
isOneToOne: false
      referencedRelation: "deals"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_subject_id_fkey"
      columns: ["subject_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"scam_evidence": {
                  Row: {
                    "created_at": string,"id": string,"path": string,"report_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"path": string,"report_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"path"?: string,"report_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "scam_evidence_report_id_fkey"
      columns: ["report_id"]
isOneToOne: false
      referencedRelation: "scam_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scam_evidence_report_id_fkey"
      columns: ["report_id"]
isOneToOne: false
      referencedRelation: "scam_reports"
      referencedColumns: ["id"]
    }
                  ]
                },"scam_reports": {
                  Row: {
                    "created_at": string,"decided_at": string | null,"decided_by": string | null,"decision_reason": string | null,"description": string,"id": string,"is_demo": boolean,"reporter_id": string,"scam_type": string,"status": string,"subject_kind": string,"subject_phone_hmac": string | null,"subject_profile_id": string | null,"subject_username": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_reason"?: string | null,"description": string,"id"?: string,"is_demo"?: boolean,"reporter_id"?: string,"scam_type": string,"status"?: string,"subject_kind": string,"subject_phone_hmac"?: string | null,"subject_profile_id"?: string | null,"subject_username"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_reason"?: string | null,"description"?: string,"id"?: string,"is_demo"?: boolean,"reporter_id"?: string,"scam_type"?: string,"status"?: string,"subject_kind"?: string,"subject_phone_hmac"?: string | null,"subject_profile_id"?: string | null,"subject_username"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "scam_reports_subject_profile_id_fkey"
      columns: ["subject_profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"scam_responses": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"decided_at": string | null,"decided_by": string | null,"decision_reason": string | null,"id": string,"kind": string,"report_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"body": string,"created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_reason"?: string | null,"id"?: string,"kind": string,"report_id": string,"status"?: string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_reason"?: string | null,"id"?: string,"kind"?: string,"report_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "scam_responses_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scam_responses_report_id_fkey"
      columns: ["report_id"]
isOneToOne: false
      referencedRelation: "scam_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scam_responses_report_id_fkey"
      columns: ["report_id"]
isOneToOne: false
      referencedRelation: "scam_reports"
      referencedColumns: ["id"]
    }
                  ]
                },"seed_teen_allow": {
                  Row: {
                    "email": string,"expires_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "email": string,"expires_at"?: string
                  }
                  Update: {
                    "email"?: string,"expires_at"?: string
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
                },"teen_blocks": {
                  Row: {
                    "blocked_id": string,"blocker_id": string,"created_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_id": string,"blocker_id"?: string,"created_at"?: string
                  }
                  Update: {
                    "blocked_id"?: string,"blocker_id"?: string,"created_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "teen_blocks_blocked_id_fkey"
      columns: ["blocked_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teen_blocks_blocker_id_fkey"
      columns: ["blocker_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"teen_comments": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"id": string,"is_demo": boolean,"moderation_reason": string | null,"post_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"body": string,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"moderation_reason"?: string | null,"post_id": string,"status"?: string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"moderation_reason"?: string | null,"post_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "teen_comments_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teen_comments_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "teen_posts"
      referencedColumns: ["id"]
    }
                  ]
                },"teen_dm_retained": {
                  Row: {
                    "body": string,"conversation_id": string,"deleted_at": string,"message_id": string,"sender_id": string | null,"sent_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"conversation_id": string,"deleted_at"?: string,"message_id": string,"sender_id"?: string | null,"sent_at": string
                  }
                  Update: {
                    "body"?: string,"conversation_id"?: string,"deleted_at"?: string,"message_id"?: string,"sender_id"?: string | null,"sent_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"teen_friendships": {
                  Row: {
                    "created_at": string,"id": string,"is_demo": boolean,"requested_by": string,"status": string,"updated_at": string,"user_hi": string,"user_lo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_demo"?: boolean,"requested_by": string,"status"?: string,"updated_at"?: string,"user_hi": string,"user_lo": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_demo"?: boolean,"requested_by"?: string,"status"?: string,"updated_at"?: string,"user_hi"?: string,"user_lo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "teen_friendships_requested_by_fkey"
      columns: ["requested_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teen_friendships_user_hi_fkey"
      columns: ["user_hi"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teen_friendships_user_lo_fkey"
      columns: ["user_lo"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"teen_group_members": {
                  Row: {
                    "created_at": string,"group_id": string,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"group_id": string,"role"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"group_id"?: string,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "teen_group_members_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "teen_groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teen_group_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"teen_groups": {
                  Row: {
                    "created_at": string,"created_by": string | null,"description": string | null,"id": string,"is_demo": boolean,"kind": string,"moderation_reason": string | null,"name": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"is_demo"?: boolean,"kind": string,"moderation_reason"?: string | null,"name": string,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"is_demo"?: boolean,"kind"?: string,"moderation_reason"?: string | null,"name"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "teen_groups_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"teen_post_images": {
                  Row: {
                    "created_at": string,"id": string,"path": string,"position": number,"post_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"path": string,"position": number,"post_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"path"?: string,"position"?: number,"post_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "teen_post_images_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "teen_posts"
      referencedColumns: ["id"]
    }
                  ]
                },"teen_posts": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"group_id": string | null,"has_images": boolean,"id": string,"is_demo": boolean,"kind": string,"moderation_reason": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"body": string,"created_at"?: string,"group_id"?: string | null,"has_images"?: boolean,"id"?: string,"is_demo"?: boolean,"kind": string,"moderation_reason"?: string | null,"status"?: string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"group_id"?: string | null,"has_images"?: boolean,"id"?: string,"is_demo"?: boolean,"kind"?: string,"moderation_reason"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "teen_posts_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teen_posts_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "teen_groups"
      referencedColumns: ["id"]
    }
                  ]
                },"teen_profiles": {
                  Row: {
                    "approved_at": string | null,"avatar_path": string | null,"created_at": string,"display_name": string,"handle_code": string,"hobbies": (string)[],"is_demo": boolean,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_at"?: string | null,"avatar_path"?: string | null,"created_at"?: string,"display_name": string,"handle_code": string,"hobbies"?: (string)[],"is_demo"?: boolean,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "approved_at"?: string | null,"avatar_path"?: string | null,"created_at"?: string,"display_name"?: string,"handle_code"?: string,"hobbies"?: (string)[],"is_demo"?: boolean,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "teen_profiles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"teen_settings": {
                  Row: {
                    "created_at": string,"dm_allowed": boolean,"friend_requests_allowed": boolean,"group_join_allowed": boolean,"teen_id": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dm_allowed"?: boolean,"friend_requests_allowed"?: boolean,"group_join_allowed"?: boolean,"teen_id": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"dm_allowed"?: boolean,"friend_requests_allowed"?: boolean,"group_join_allowed"?: boolean,"teen_id"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "teen_settings_teen_id_fkey"
      columns: ["teen_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teen_settings_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"teen_signup_state": {
                  Row: {
                    "cap": number,"id": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cap"?: number,"id"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "cap"?: number,"id"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"trust_scores": {
                  Row: {
                    "breakdown": NonNullable<Json>,"computed_at": string,"score": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "breakdown": NonNullable<Json>,"computed_at"?: string,"score": number,"user_id": string
                  }
                  Update: {
                    "breakdown"?: NonNullable<Json>,"computed_at"?: string,"score"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "trust_scores_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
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
            "invite_stats": {
                  Row: {
                    "code": string,"created_at": string,"id": string,"joined": number | null
                  }
                  ComputedFields: never
                  Insert: {
                           "code"?: string | null,"created_at"?: string | null,"id"?: string | null,"joined"?: never
                         }
                        Update: {
                           "code"?: string | null,"created_at"?: string | null,"id"?: string | null,"joined"?: never
                         }
                        Relationships: [
                    
                  ]
                },"profile_private_staff": {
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
                },"scam_public": {
                  Row: {
                    "decided_at": string | null,"decision_summary": string | null,"id": string,"is_demo": boolean,"response": string | null,"scam_type": string,"subject_handle": string | null,"subject_kind": string
                  }
                  ComputedFields: never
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
            "admin_metrics":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_search_users":
{ Args: { "p_after_id"?: string,"p_after_ts"?: string,"p_limit"?: number,"p_q": string }; Returns: {
              "created_at": string,"display_name": string,"handle": string,"id": string,"role": string,"space": string,"status": string,"verified": boolean
            }[]
                           },
"anonymize_market":
{ Args: { "p_tomb": string,"p_uid": string }; Returns: undefined
                           },
"anonymize_news":
{ Args: { "p_uid": string }; Returns: undefined
                           },
"anonymize_social":
{ Args: { "p_uid": string }; Returns: undefined
                           },
"anonymize_teen":
{ Args: { "p_uid": string }; Returns: undefined
                           },
"anonymize_user":
{ Args: { "p_uid": string }; Returns: undefined
                           },
"apply_outlet":
{ Args: { "p_cert_path": string,"p_consent_version": string,"p_description": string,"p_id": string,"p_name": string,"p_slug": string }; Returns: string
                           },
"can_be_parent":
{ Args: { "p_uid": string }; Returns: string
                           },
"can_repost":
{ Args: { "p_post": string }; Returns: boolean
                           },
"can_see_user":
{ Args: { "uid": string }; Returns: boolean
                           },
"can_send_message":
{ Args: { "p_conversation": string }; Returns: boolean
                           },
"cancel_account_deletion":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"check_parent_token":
{ Args: { "p_token_hash": string }; Returns: {
              "approved_at": string | null,
"birthdate_attested": boolean,
"created_at": string,
"decided_at": string | null,
"expires_at": string,
"id": string,
"is_demo": boolean,
"parent_email_hash": string | null,
"parent_id": string | null,
"revoke_reason": string | null,
"status": string,
"teen_id": string,
"token_hash": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "parent_links"
        isOneToOne: true
        isSetofReturn: false
      } },
"check_rate_limit":
{ Args: { "max": number,"scope": string,"subject": string,"window_sec": number }; Returns: Json
                           },
"compute_trust_score":
{ Args: { "p_uid": string }; Returns: Json
                           },
"confirm_deal":
{ Args: { "p_deal": string }; Returns: Json
                           },
"conversation_flag_ok":
{ Args: { "p_conversation": string }; Returns: boolean
                           },
"conversation_peer":
{ Args: { "p_conversation": string }; Returns: string
                           },
"conversation_space_ok":
{ Args: { "p_conversation": string }; Returns: boolean
                           },
"create_invite":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"create_parent_link":
{ Args: { "p_email_hash": string,"p_token_hash": string }; Returns: string
                           },
"create_source":
{ Args: { "p_kind"?: string,"p_label": string,"p_slug": string }; Returns: string
                           },
"decide_outlet":
{ Args: { "p_decision": string,"p_id": string,"p_reason": string }; Returns: undefined
                           },
"decide_report":
{ Args: { "p_content_action"?: string,"p_decision": string,"p_id": string,"p_reason": string }; Returns: undefined
                           },
"decide_scam_report":
{ Args: { "p_decision": string,"p_id": string,"p_reason": string }; Returns: undefined
                           },
"decide_scam_response":
{ Args: { "p_decision": string,"p_id": string,"p_reason": string }; Returns: undefined
                           },
"decide_teen_content":
{ Args: { "p_decision": string,"p_id": string,"p_reason": string,"p_type": string }; Returns: undefined
                           },
"decide_verification":
{ Args: { "p_decision": string,"p_hmac"?: string,"p_reason_code"?: string,"p_reason_note"?: string,"p_request": string }; Returns: Json
                           },
"demo_visible":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"due_account_deletions":
{ Args: { "p_limit"?: number }; Returns: string[]
                           },
"edit_article":
{ Args: { "p_body": string,"p_id": string,"p_summary": string,"p_title": string }; Returns: string
                           },
"export_my_rows":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"feed_page":
{ Args: { "p_id"?: string,"p_limit"?: number,"p_tier"?: number,"p_ts"?: string }; Returns: {
              "author_id": string,"body": string,"business_id": string,"comment_count": number,"created_at": string,"edited_at": string,"id": string,"kind": string,"like_count": number,"repost_of": string,"tier": number
            }[]
                           },
"has_active_sanction":
{ Args: { "uid": string }; Returns: boolean
                           },
"has_role":
{ Args: { "r": string }; Returns: boolean
                           },
"hook_password_verification_attempt":
{ Args: { "event": Json }; Returns: Json
                           },
"is_active":
{ Args: { "uid": string }; Returns: boolean
                           },
"is_active_source":
{ Args: { "p_slug": string }; Returns: boolean
                           },
"is_banned":
{ Args: { "uid": string }; Returns: boolean
                           },
"is_blocked_between":
{ Args: { "a": string,"b": string }; Returns: boolean
                           },
"is_feature_on":
{ Args: { "flag_name": string }; Returns: boolean
                           },
"is_outlet_owner":
{ Args: { "p_outlet": string }; Returns: boolean
                           },
"is_outlet_writer":
{ Args: { "p_outlet": string,"p_uid"?: string }; Returns: boolean
                           },
"is_parent_of":
{ Args: { "p_parent": string,"p_teen": string }; Returns: boolean
                           },
"is_staff":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_teen_account":
{ Args: { "p_uid": string }; Returns: boolean
                           },
"is_teen_approved":
{ Args: { "p_uid": string }; Returns: boolean
                           },
"is_teen_group_member":
{ Args: { "p_group": string,"p_uid": string }; Returns: boolean
                           },
"is_verified":
{ Args: { "uid": string }; Returns: boolean
                           },
"me_summary":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"metrics_snapshot":
{ Args: { "p_day": string }; Returns: Json
                           },
"moderate_content":
{ Args: { "p_action": string,"p_reason": string,"p_report"?: string,"p_target_id": string,"p_target_type": string }; Returns: undefined
                           },
"my_blocks":
{ Args: Record<PropertyKey, never>; Returns: {
              "avatar_path": string,"created_at": string,"display_name": string,"handle": string,"user_id": string
            }[]
                           },
"my_email_hash":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"my_mutes":
{ Args: Record<PropertyKey, never>; Returns: {
              "avatar_path": string,"created_at": string,"display_name": string,"handle": string,"user_id": string
            }[]
                           },
"my_session_state":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"my_space":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"my_teen_approved":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"new_teen_handle_code":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"note_author":
{ Args: { "p_note": string }; Returns: string
                           },
"note_bridge_status":
{ Args: { "p_note": string }; Returns: string
                           },
"note_ratings_recent":
{ Args: Record<PropertyKey, never>; Returns: {
              "helpful": boolean,"note_id": string,"rater_id": string
            }[]
                           },
"notify":
{ Args: { "p_actor": string,"p_target_id": string,"p_target_type": string,"p_type": string,"p_user": string }; Returns: undefined
                           },
"open_conversation":
{ Args: { "p_other": string }; Returns: string
                           },
"open_outlet_cert":
{ Args: { "p_id": string }; Returns: string
                           },
"open_teen_conversation":
{ Args: { "p_other": string }; Returns: string
                           },
"outlet_docs_due":
{ Args: { "p_cutoff": string,"p_limit"?: number }; Returns: {
              "path": string
            }[]
                           },
"outlet_folder_writable":
{ Args: { "p_folder": string }; Returns: boolean
                           },
"owns_business":
{ Args: { "p_business": string }; Returns: boolean
                           },
"parent_link_preview":
{ Args: { "p_token_hash": string }; Returns: Json
                           },
"parent_overview":
{ Args: { "p_teen": string }; Returns: Json
                           },
"peek_rate_limit":
{ Args: { "max": number,"scope": string,"subject": string,"window_sec": number }; Returns: Json
                           },
"promote_teens":
{ Args: { "p_user"?: string }; Returns: number
                           },
"publish_article":
{ Args: { "p_author_name": string,"p_body": string,"p_outlet": string,"p_sources": Json,"p_title": string }; Returns: string
                           },
"purge_metadata":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"purge_rate_limits":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"purge_teen_archives":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"record_source_visit":
{ Args: { "p_slug": string }; Returns: boolean
                           },
"refresh_metrics":
{ Args: { "p_from"?: string,"p_to"?: string }; Returns: number
                           },
"refresh_teen_approval":
{ Args: { "p_teen": string }; Returns: undefined
                           },
"replace_note_clusters":
{ Args: { "p_rows": Json }; Returns: number
                           },
"report_details":
{ Args: { "p_id": string }; Returns: Json
                           },
"request_account_deletion":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"respond_parent_link":
{ Args: { "p_accept": boolean,"p_attest": boolean,"p_consent_version": string,"p_token_hash": string }; Returns: string
                           },
"respond_scam_report":
{ Args: { "p_body": string,"p_kind": string,"p_report": string }; Returns: string
                           },
"revoke_parent_link":
{ Args: { "p_link": string }; Returns: undefined
                           },
"scam_check":
{ Args: { "p_handle"?: string,"p_phone_hmac"?: string }; Returns: {
              "decided_at": string | null,
"decision_summary": string | null,
"id": string,
"is_demo": boolean,
"response": string | null,
"scam_type": string,
"subject_handle": string | null,
"subject_kind": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "scam_public"
        isOneToOne: false
        isSetofReturn: true
      } },
"scam_folder_writable":
{ Args: { "p_folder": string }; Returns: boolean
                           },
"search_businesses":
{ Args: { "p_id"?: string,"p_limit"?: number,"p_q": string,"p_ts"?: string }; Returns: {
              "avatar_path": string | null,
"bio": string | null,
"category_id": string,
"city": string | null,
"contact_kind": string,
"contact_value": string | null,
"created_at": string,
"id": string,
"is_demo": boolean,
"moderation_reason": string | null,
"name": string,
"owner_id": string,
"status": string,
"updated_at": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "businesses"
        isOneToOne: false
        isSetofReturn: true
      } },
"search_like":
{ Args: { "p_q": string }; Returns: string
                           },
"search_people":
{ Args: { "p_id"?: string,"p_limit"?: number,"p_q": string,"p_ts"?: string }; Returns: {
              "avatar_path": string,"city": string,"created_at": string,"display_name": string,"handle": string,"id": string
            }[]
                           },
"search_posts":
{ Args: { "p_id"?: string,"p_kind"?: string,"p_limit"?: number,"p_q": string,"p_ts"?: string }; Returns: {
              "author_id": string,
"body": string,
"business_id": string | null,
"comment_count": number,
"created_at": string,
"edited_at": string | null,
"id": string,
"is_demo": boolean,
"kind": string,
"like_count": number,
"moderation_reason": string | null,
"repost_of": string | null,
"status": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "posts"
        isOneToOne: false
        isSetofReturn: true
      } },
"search_query":
{ Args: { "p_q": string }; Returns: string
                           },
"seed_allow_teen":
{ Args: { "p_email": string }; Returns: undefined
                           },
"set_teen_signup_cap":
{ Args: { "p_cap": number }; Returns: number
                           },
"start_deal":
{ Args: { "p_listing": string }; Returns: string
                           },
"submit_scam_report":
{ Args: { "p_consent_version": string,"p_description": string,"p_handle": string,"p_id": string,"p_paths": (string)[],"p_phone_hmac": string,"p_scam_type": string,"p_subject_kind": string }; Returns: string
                           },
"submit_verification":
{ Args: { "p_front": string,"p_request": string,"p_selfie": string }; Returns: undefined
                           },
"take_teen_signup_slot":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"teen_active_count":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"teen_are_friends":
{ Args: { "p_a": string,"p_b": string }; Returns: boolean
                           },
"teen_blocked_between":
{ Args: { "p_a": string,"p_b": string }; Returns: boolean
                           },
"teen_can_block":
{ Args: { "p_blocked": string }; Returns: boolean
                           },
"teen_can_dm":
{ Args: { "p_a": string,"p_b": string }; Returns: boolean
                           },
"teen_can_see":
{ Args: { "p_target": string,"p_viewer": string }; Returns: boolean
                           },
"teen_can_view_post":
{ Args: { "p_post": string }; Returns: boolean
                           },
"teen_enabled":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"teen_group_active":
{ Args: { "p_group": string }; Returns: boolean
                           },
"teen_in_space":
{ Args: { "p_uid": string }; Returns: boolean
                           },
"teen_pair_in_space":
{ Args: { "p_a": string,"p_b": string }; Returns: boolean
                           },
"teen_post_visible":
{ Args: { "p_author": string,"p_group": string,"p_status": string,"p_viewer": string }; Returns: boolean
                           },
"teen_profile_visible":
{ Args: { "p_target": string,"p_viewer": string }; Returns: boolean
                           },
"teen_remove_friend":
{ Args: { "p_other": string,"p_teen"?: string }; Returns: undefined
                           },
"teen_request_friend":
{ Args: { "p_handle_code"?: string,"p_user"?: string }; Returns: string
                           },
"teen_respond_friend":
{ Args: { "p_accept": boolean,"p_id": string }; Returns: undefined
                           },
"teen_signup_open":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"touch_activity":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"touch_login":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"trust_breakdown":
{ Args: { "p_deals": number,"p_old": boolean,"p_reviews": number,"p_scams": number,"p_star_sum": number,"p_verified": boolean }; Returns: Json
                           },
"unlock_verification":
{ Args: { "p_reason": string,"p_user": string }; Returns: undefined
                           },
"update_teen_settings":
{ Args: { "p_dm"?: boolean,"p_friend_requests"?: boolean,"p_group_join"?: boolean,"p_teen": string }; Returns: {
              "created_at": string,
"dm_allowed": boolean,
"friend_requests_allowed": boolean,
"group_join_allowed": boolean,
"teen_id": string,
"updated_at": string,
"updated_by": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "teen_settings"
        isOneToOne: true
        isSetofReturn: false
      } },
"user_age":
{ Args: { "birthdate": string }; Returns: number
                           },
"user_storage_objects":
{ Args: { "p_uid": string }; Returns: {
              "bucket": string,"path": string
            }[]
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
