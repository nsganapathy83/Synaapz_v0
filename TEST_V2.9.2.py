#!/usr/bin/env python3
"""
Synaapz v2.9.2 - Test Script
This script verifies all critical fixes are working
"""

import sqlite3
import os

print("=" * 70)
print("SYNAAPZ v2.9.2 - DATABASE VERIFICATION TEST")
print("=" * 70)

# Check if database exists
if not os.path.exists('synaapz.db'):
    print("\n❌ ERROR: synaapz.db not found!")
    print("Run 'python app.py' first to create the database")
    exit(1)

conn = sqlite3.connect('synaapz.db')
cursor = conn.cursor()

print("\n1. Checking TASKS table structure...")
cursor.execute("PRAGMA table_info(tasks)")
columns = {col[1]: col[2] for col in cursor.fetchall()}

print(f"   Found {len(columns)} columns in tasks table")

# Check for is_deleted column
if 'is_deleted' in columns:
    print("   ✅ is_deleted column EXISTS")
else:
    print("   ❌ is_deleted column MISSING - will be added on startup")

# Check for is_archived column
if 'is_archived' in columns:
    print("   ✅ is_archived column exists")
else:
    print("   ❌ is_archived column missing")

print("\n2. Checking PROJECTS table structure...")
cursor.execute("PRAGMA table_info(projects)")
columns = {col[1]: col[2] for col in cursor.fetchall()}

if 'status' in columns:
    print("   ✅ status column EXISTS (used for Active/Inactive)")
else:
    print("   ❌ status column MISSING")

if 'is_active' in columns:
    print("   ⚠️  is_active column exists (not used in v2.9.2)")
else:
    print("   ✅ is_active column doesn't exist (correct)")

print("\n3. Checking FAQ_PAGES table...")
cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='faq_pages'")
if cursor.fetchone():
    print("   ✅ faq_pages table EXISTS")
    cursor.execute("SELECT COUNT(*) FROM faq_pages")
    count = cursor.fetchone()[0]
    print(f"   Found {count} FAQ pages stored")
else:
    print("   ❌ faq_pages table MISSING - will be created on startup")

print("\n4. Checking TASKS data...")
cursor.execute("SELECT COUNT(*) FROM tasks WHERE is_deleted = 1")
deleted_count = cursor.fetchone()[0]
print(f"   Deleted tasks (in trash): {deleted_count}")

cursor.execute("SELECT COUNT(*) FROM tasks WHERE is_deleted = 0 AND is_archived = 0")
active_count = cursor.fetchone()[0]
print(f"   Active tasks: {active_count}")

cursor.execute("SELECT COUNT(*) FROM tasks WHERE is_archived = 1")
archived_count = cursor.fetchone()[0]
print(f"   Archived tasks: {archived_count}")

print("\n5. Checking PROJECTS data...")
cursor.execute("SELECT prj_id, name, status FROM projects")
projects = cursor.fetchall()
active_projects = [p for p in projects if p[2] and p[2].lower() == 'active']
inactive_projects = [p for p in projects if p[2] and p[2].lower() == 'inactive']

print(f"   Total projects: {len(projects)}")
print(f"   Active projects: {len(active_projects)}")
print(f"   Inactive projects: {len(inactive_projects)}")

if len(active_projects) > 0:
    print("\n   Active Projects:")
    for p in active_projects[:5]:
        print(f"   - {p[1]} (status: {p[2]})")

conn.close()

print("\n" + "=" * 70)
print("EXPECTED BEHAVIOR:")
print("=" * 70)
print("""
✅ Fix 2 (Hide Completed Tasks):
   - When checked: Tasks with status 'Done' should disappear
   - When unchecked: Tasks with status 'Done' should reappear
   - Checkbox state should persist when switching projects

✅ Fix 5 (FAQ URLs):
   - Links like 'www.google.com' should open as 'https://www.google.com'
   - Links should open in NEW TAB
   - Export button should NOT be affected

✅ Fix 6 (Trash System):
   - Delete button should move task to trash (is_deleted = 1)
   - Trash page should show deleted tasks
   - Restore button should set is_deleted = 0
   - Delete Forever should permanently remove task
""")

print("\n" + "=" * 70)
print("MANUAL TESTING REQUIRED:")
print("=" * 70)
print("""
1. Start the app: python app.py
2. Open browser: http://127.0.0.1:5000

TEST 2: Hide Completed Tasks
-----------------------------
1. Go to Projects page
2. Select a project that has tasks with 'Done' status
3. Check 'Hide Completed Tasks' checkbox
   → Done tasks should disappear
4. Uncheck 'Hide Completed Tasks' checkbox
   → Done tasks should reappear
5. Switch to different project
   → Checkbox state should be preserved

TEST 5: FAQ URLs
----------------
1. Go to Quick Links page
2. Click Edit
3. Add text: "Visit www.google.com"
4. Click Save
5. Click the link
   → Should open https://www.google.com in NEW TAB
6. Click Export Tasks button (top right)
   → Should download CSV file (NOT open as link!)

TEST 6: Trash System
--------------------
1. Go to Tasks page
2. Delete any task (click trash icon)
   → Task should disappear from list
3. Go to Trash page (sidebar)
   → Deleted task should appear here
4. Click 'Restore' button
   → Task should return to Tasks list
5. Delete the task again
6. Go to Trash page
7. Click 'Delete Forever'
   → Confirm deletion
   → Task should be permanently removed
""")

print("\n" + "=" * 70)
print("IF TRASH IS EMPTY:")
print("=" * 70)
print("""
1. Open browser console (F12)
2. Go to Trash page
3. Check console for logs:
   - 'Loading trash page...'
   - 'Trash API response status: 200'
   - 'Trash tasks received: X [...]'

4. If you see errors, check:
   - Is app.py running?
   - Is migration running on startup?
   - Check terminal for 'Adding is_deleted column...' message
""")

print("\n✅ Database verification complete!")
print("Now run the manual tests above to verify all fixes.\n")
