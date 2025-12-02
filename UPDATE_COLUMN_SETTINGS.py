#!/usr/bin/env python3
"""
Update Column Settings for Versioned Schema
This script updates the column_settings table to use task_id and version_number instead of id
"""

import sqlite3
import os

if not os.path.exists('synaapz.db'):
    print("❌ No database found. This script is for existing databases only.")
    exit(0)

conn = sqlite3.connect('synaapz.db')
cursor = conn.cursor()

print("=" * 70)
print("UPDATING COLUMN SETTINGS FOR VERSIONED SCHEMA")
print("=" * 70)

try:
    # Check if column_settings table exists
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='column_settings'")
    if not cursor.fetchone():
        print("\n⚠️  column_settings table doesn't exist. Skipping update.")
        conn.close()
        exit(0)
    
    # Check if 'id' column setting exists
    cursor.execute("SELECT column_name FROM column_settings WHERE column_name = 'id'")
    if cursor.fetchone():
        print("\n🔧 Updating 'id' column to 'task_id'...")
        
        # Delete old 'id' column setting
        cursor.execute("DELETE FROM column_settings WHERE column_name = 'id'")
        
        # Add task_id column setting
        cursor.execute("""
            INSERT INTO column_settings 
            (column_name, display_name, column_type, is_visible, is_default, is_locked, is_filterable, sort_order)
            VALUES ('task_id', 'Task ID', 'text', 1, 1, 1, 0, 0)
        """)
        
        # Add version_number column setting
        cursor.execute("""
            INSERT INTO column_settings 
            (column_name, display_name, column_type, is_visible, is_default, is_locked, is_filterable, sort_order)
            VALUES ('version_number', 'Version', 'text', 1, 1, 0, 0, 1)
        """)
        
        # Update sort_order for other columns (shift by 1)
        cursor.execute("""
            UPDATE column_settings 
            SET sort_order = sort_order + 1
            WHERE column_name NOT IN ('task_id', 'version_number')
        """)
        
        conn.commit()
        print("✅ Updated column settings!")
        print("   - Removed: 'id' (number)")
        print("   - Added: 'task_id' (text, auto-generated)")
        print("   - Added: 'version_number' (text, auto-generated)")
    else:
        print("\n✅ Column settings already updated (no 'id' column found)")
    
    conn.close()
    
    print("\n" + "=" * 70)
    print("UPDATE COMPLETE!")
    print("=" * 70)
    print("""
Now when you:
- View tasks table → You'll see TASK-0001, TASK-0002, etc.
- Add new task → Task ID is auto-generated (not editable)
- Edit task → Task ID is read-only
    """)
    
except Exception as e:
    print(f"\n❌ Error: {e}")
    conn.rollback()
    conn.close()
