# PRD — Kanban Task Management Module

**Product:** Property Management SaaS
**Module:** Kanban Tasks
**Version:** MVP / v1
**Status:** Draft

---

## 1. Product Goal

Kanban-модуль предназначен для управления операционными задачами, связанными с конкретными объектами недвижимости.

Типичные задачи:

* Repair leaking faucet
* Replace damaged drywall
* Paint bedroom
* Inspect unit after tenant move-out
* Install kitchen cabinets
* Clean property before showing
* Replace smoke detector
* Upload completion photos

Система должна позволять пользователю за несколько секунд понять:

**что происходит на объекте, кто отвечает за работу, какой у неё статус и когда она должна быть закончена.**

### Основной принцип

Kanban — это **представление задач**, а не отдельная сущность.

```text
Organization
    │
    ├── Users
    │
    └── Properties
          │
          └── Units / Areas
                │
                └── Tasks
                     │
                     ├── Assignee
                     ├── Status
                     ├── Priority
                     ├── Due Date
                     ├── Photos
                     └── Comments
```

Одна и та же Task позже сможет отображаться как:

* Kanban
* List
* Calendar
* My Tasks
* Property timeline

без дублирования данных.

---

# 2. Roles

## 2.1 Organization Owner

Владелец аккаунта/компании.

### Может:

* создавать properties;
* создавать и редактировать задачи;
* назначать задачи;
* видеть все задачи организации;
* менять статусы;
* удалять/архивировать задачи;
* управлять пользователями;
* управлять ролями;
* видеть задачи всех объектов.

---

## 2.2 Property Manager

Основной пользователь Kanban.

### Может:

* создавать задачи;
* редактировать задачи;
* назначать исполнителей;
* устанавливать priority;
* устанавливать due date;
* менять статус;
* добавлять комментарии;
* добавлять фотографии;
* видеть задачи доступных ему properties.

### Не должен:

* управлять billing;
* менять Organization Owner;
* видеть properties, к которым у него нет доступа.

---

## 2.3 Worker / Contractor

Исполнитель работы.

Например:

* carpenter;
* electrician;
* plumber;
* painter;
* cleaner;
* maintenance worker.

### Может:

* видеть назначенные ему задачи;
* открывать детали задачи;
* менять статус разрешённым способом;
* добавлять комментарии;
* загружать фотографии;
* отмечать работу завершённой.

### Не может:

* управлять пользователями;
* удалять задачи;
* менять property;
* назначать других пользователей;
* видеть чужие задачи без соответствующего доступа.

---

## 2.4 Viewer

Например:

* landlord;
* property owner;
* supervisor;
* client.

### Может:

* просматривать Kanban;
* открывать задачи;
* смотреть фотографии;
* смотреть статус.

### Не может:

* создавать задачи;
* редактировать задачи;
* перемещать карточки;
* назначать исполнителей.

---

# 3. Permission Model

Permissions должны проверяться **backend/database level**, а не только скрытием кнопок в UI.

Пример:

| Action              | Owner | Manager |               Worker | Viewer |
| ------------------- | ----: | ------: | -------------------: | -----: |
| View task           |     ✓ |       ✓ | Assigned/access only |      ✓ |
| Create task         |     ✓ |       ✓ |                    ✗ |      ✗ |
| Edit task           |     ✓ |       ✓ |              Limited |      ✗ |
| Assign worker       |     ✓ |       ✓ |                    ✗ |      ✗ |
| Change priority     |     ✓ |       ✓ |                    ✗ |      ✗ |
| Change status       |     ✓ |       ✓ |                    ✓ |      ✗ |
| Comment             |     ✓ |       ✓ |                    ✓ |      ✗ |
| Upload photos       |     ✓ |       ✓ |                    ✓ |      ✗ |
| Delete/archive task |     ✓ |       ✓ |                    ✗ |      ✗ |

---

# 4. Kanban Workflow

Для MVP использовать фиксированный workflow:

```text
BACKLOG
   ↓
TO DO
   ↓
IN PROGRESS
   ↓
BLOCKED
   ↓
DONE
```

При этом `Blocked` логически может возникнуть во время выполнения.

Пример:

```text
TO DO
  │
  ▼
IN PROGRESS ─────► BLOCKED
  │                  │
  │                  └────► IN PROGRESS
  ▼
DONE
```

## Почему не делать customizable columns сейчас

Пользовательские workflows резко увеличивают сложность:

* database model;
* permissions;
* drag-and-drop;
* reporting;
* automation;
* migrations;
* analytics.

Для MVP это не даёт достаточной ценности.

---

# 5. Task Data Model

Минимальная Task должна содержать:

```text
Task
 ├── id
 ├── organization_id
 ├── property_id
 ├── unit_id / area_id (optional)
 ├── title
 ├── description
 ├── status
 ├── priority
 ├── assignee_id
 ├── created_by
 ├── due_date
 ├── created_at
 ├── updated_at
 └── completed_at
```

### Priority

```text
LOW
MEDIUM
HIGH
URGENT
```

Default:

```text
MEDIUM
```

---

# 6. Task Card

Карточка Kanban должна показывать только информацию, необходимую для быстрого принятия решения.

Пример:

```text
┌──────────────────────────────┐
│ 🔴 URGENT                    │
│                              │
│ Fix leaking kitchen faucet   │
│                              │
│ 📍 15 King St · Unit 2       │
│ 👤 John                      │
│ 📅 Aug 25                    │
│                              │
│ 💬 3   📷 4                  │
└──────────────────────────────┘
```

Не показывать description целиком непосредственно на карточке.

---

# 7. Task Details

Клик по карточке открывает Task Details.

Предпочтительно:

```text
Kanban
┌──────────────────────────────────────────────┐
│                    │                         │
│ cards              │ TASK DETAILS            │
│                    │                         │
│                    │ Fix leaking faucet      │
│                    │                         │
│                    │ Property                │
│                    │ Unit                    │
│                    │ Assignee                │
│                    │ Priority                │
│                    │ Due date                │
│                    │                         │
│                    │ Description             │
│                    │                         │
│                    │ Photos                  │
│                    │                         │
│                    │ Comments                │
└──────────────────────────────────────────────┘
```

Для desktop — side panel/drawer.

Для mobile — full-screen Task Details.

---

# 8. User Stories

## US-01 — Create Task

**As a Property Manager**,
I want to create a task for a property,
so that required work can be tracked.

### Acceptance Criteria

Manager может указать:

* title;
* description;
* property;
* unit/area;
* assignee;
* priority;
* due date.

После создания задача появляется в Kanban без полной перезагрузки страницы.

---

## US-02 — Assign Worker

**As a Property Manager**,
I want to assign a worker to a task,
so that responsibility is clear.

### Acceptance Criteria

Manager выбирает пользователя из доступных участников организации.

Worker получает задачу в `My Tasks`.

---

## US-03 — Change Status

**As a Worker**,
I want to update task status,
so that the manager knows the current progress.

Worker может менять:

```text
TO DO
→ IN PROGRESS
→ BLOCKED
→ DONE
```

---

## US-04 — Drag Task

**As a Manager**,
I want to drag a card between columns,
so that updating progress is fast.

### Acceptance Criteria

Drag:

```text
TO DO → IN PROGRESS
```

должен изменить `task.status`.

Backend является source of truth.

Если backend update завершился ошибкой, UI должен вернуть карточку в предыдущую колонку.

---

## US-05 — Mark Task Blocked

**As a Worker**,
I want to mark a task as blocked,
so that management knows intervention is required.

При переходе в `BLOCKED` система запрашивает:

```text
Reason for blocking
```

Например:

* Waiting for materials
* Waiting for access
* Waiting for approval
* Another trade must finish first
* Other

Для MVP можно хранить reason как текст.

---

## US-06 — Complete Task

**As a Worker**,
I want to mark work as complete,
so that the manager knows the work is finished.

При:

```text
status = DONE
```

backend устанавливает:

```text
completed_at = current_timestamp
```

---

## US-07 — Add Completion Photos

**As a Worker**,
I want to upload photos,
so that completed work can be verified remotely.

Поддержать:

```text
JPEG
PNG
WEBP
```

Фотографии связаны с конкретной task.

---

## US-08 — Comment on Task

**As a Manager or Worker**,
I want to leave comments,
so that communication about the job remains attached to the task.

Comment:

```text
id
task_id
author_id
body
created_at
```

---

## US-09 — Filter Tasks

**As a Manager**,
I want to filter Kanban,
so that I can quickly focus on relevant work.

MVP filters:

* property;
* assignee;
* priority;
* status;
* overdue.

---

## US-10 — My Tasks

**As a Worker**,
I want to see only tasks assigned to me,
so that I know what work I need to perform.

Предусмотреть отдельный view:

```text
My Tasks
```

с фильтром:

```text
assignee_id = current_user
```

---

# 9. Overdue Logic

Task считается overdue, если:

```text
due_date < today
AND
status != DONE
```

UI показывает визуальный warning.

Например:

```text
⚠ 2 days overdue
```

Не создавать отдельный `OVERDUE` status.

Это вычисляемое состояние, а не workflow state.

---

# 10. Edge Cases

## 10.1 Deleted / Deactivated Worker

Если Worker деактивирован:

* существующие tasks сохраняются;
* имя пользователя остаётся в истории;
* активные задачи становятся unassigned или требуют reassignment.

Рекомендуемое поведение MVP:

```text
Assignee: Former user
⚠ Needs reassignment
```

Не удалять исторические данные пользователя физически.

---

## 10.2 Property Archived

Если property архивирован:

* нельзя создавать новые tasks;
* существующие tasks остаются доступны в history;
* открытые tasks требуют предупреждения.

---

## 10.3 Two Users Move Same Card

Manager A:

```text
TO DO → IN PROGRESS
```

Manager B одновременно:

```text
TO DO → DONE
```

Backend должен быть source of truth.

Для MVP достаточно last-write-wins + обновление состояния клиента после server response.

Позже можно добавить optimistic concurrency/versioning.

---

## 10.4 Network Failure During Drag

UI может использовать optimistic update.

Если API request fails:

```text
rollback card
+
show error
```

Например:

> Couldn't update task. Try again.

---

## 10.5 Worker Tries to Edit Unauthorized Task

Даже если пользователь вручную вызывает API:

```text
PATCH /tasks/{id}
```

backend должен вернуть:

```text
403 Forbidden
```

UI permissions недостаточно.

---

## 10.6 Task Has No Assignee

Разрешить:

```text
assignee_id = null
```

Карточка показывает:

```text
Unassigned
```

Manager должен иметь возможность фильтровать такие задачи.

---

## 10.7 Due Date Removed

Разрешить:

```text
due_date = null
```

Не каждая maintenance task обязана иметь deadline.

---

## 10.8 DONE → Reopened

Manager должен иметь возможность вернуть:

```text
DONE → IN PROGRESS
```

При reopen:

```text
completed_at = null
```

Worker может делать это только если permission model это разрешает.

---

## 10.9 Task Deleted Accidentally

Для business data лучше не использовать hard delete.

Использовать:

```text
archived_at
```

или:

```text
is_archived
```

Archived tasks не отображаются на основном Kanban.

---

# 11. MVP Scope

## Must Have

### Kanban

* fixed columns;
* task cards;
* drag-and-drop;
* server persistence.

### Tasks

* create;
* view;
* edit;
* archive;
* assign;
* change status;
* priority;
* due date.

### Property Context

Каждая task принадлежит:

```text
Organization
→ Property
→ optional Unit/Area
```

### Collaboration

* comments;
* photos.

### Filtering

* property;
* assignee;
* priority;
* overdue.

### Security

* role-based access;
* organization isolation;
* property access control;
* server-side authorization.

### Worker Experience

* My Tasks;
* mobile-friendly task details;
* status updates;
* photo upload.

---

# 12. What NOT to Build Yet

Это критически важная часть MVP.

## ❌ Custom Kanban Columns

Не делать:

```text
Inspection
Waiting Client
Waiting Materials
Ready for Invoice
etc.
```

Сначала проверить, достаточно ли базового workflow.

---

## ❌ Workflow Builder

Не строить:

```text
IF status = DONE
THEN create inspection
AND notify manager
```

Это отдельный большой продукт.

---

## ❌ Task Dependencies

Не делать полноценные:

```text
Task B blocked by Task A
```

В MVP достаточно `BLOCKED + reason`.

---

## ❌ Subtasks

Не строить дерево:

```text
Renovate Kitchen
 ├── Demolition
 ├── Electrical
 ├── Plumbing
 ├── Cabinets
 └── Painting
```

Пока создавать отдельные обычные tasks.

---

## ❌ Recurring Tasks Engine

Не делать сложные recurrence rules:

```text
every second Monday
except holidays
until...
```

Recurring maintenance добавить после MVP.

---

## ❌ Gantt Chart

Не нужен.

Он увеличивает сложность, но почти не улучшает основной workflow MVP.

---

## ❌ Advanced Notifications

Не строить notification engine с:

* email rules;
* SMS;
* push;
* digest;
* escalation chains.

В MVP достаточно минимальных in-app indicators.

---

## ❌ AI Task Generation

Не добавлять пока:

```text
"AI, inspect these photos and create maintenance tasks"
```

Сначала нужен стабильный task workflow и реальные пользовательские данные.

---

## ❌ Time Tracking Inside Kanban

Не смешивать Kanban и time tracking.

Позже:

```text
Task
   │
   └── Time Entries
```

Time Tracking должен быть отдельным модулем.

---

## ❌ Financial Tracking

Не добавлять в Task:

* invoices;
* contractor payments;
* purchase orders;
* accounting;
* payroll.

Можно предусмотреть архитектурные связи, но не UI MVP.

---

# 13. Recommended MVP Screens

Для первой версии достаточно пяти экранов:

```text
1. Property Kanban

2. My Tasks

3. Create Task

4. Task Details

5. Task Edit
```

Create/Edit могут быть modal/drawer вместо отдельных routes.

---

# 14. Recommended Backend Entities

Минимальная модель:

```text
organizations

users

organization_members

properties

property_members

units

tasks

task_comments

task_attachments
```

Связи:

```text
Organization
 │
 ├── Members
 │
 └── Properties
       │
       ├── Units
       │
       └── Tasks
             │
             ├── Assignee
             ├── Comments
             └── Attachments
```

---

# 15. API — MVP

Пример REST API:

```text
GET    /properties/:propertyId/tasks

POST   /tasks

GET    /tasks/:taskId

PATCH  /tasks/:taskId

DELETE /tasks/:taskId
```

Status:

```text
PATCH /tasks/:taskId/status
```

Assignment:

```text
PATCH /tasks/:taskId/assignee
```

Comments:

```text
GET  /tasks/:taskId/comments
POST /tasks/:taskId/comments
```

Attachments:

```text
GET    /tasks/:taskId/attachments
POST   /tasks/:taskId/attachments
DELETE /attachments/:attachmentId
```

---

# 16. Non-Functional Requirements

## Security

Tenant isolation обязательна.

Пользователь Organization A никогда не должен получить Task Organization B даже через прямой API request.

Каждый запрос должен фактически проверять:

```text
current_user
    ↓
organization membership
    ↓
property access
    ↓
task permission
```

---

## Performance

Initial target:

```text
≤ 500 active tasks/property
```

Kanban не должен загружать полную историю комментариев и фотографии для каждой карточки.

Board endpoint возвращает lightweight task representation.

Task Details загружаются отдельно.

---

## Mobile

Worker workflow должен проектироваться mobile-first:

```text
Open My Tasks
     ↓
Select Task
     ↓
Start Work
     ↓
Upload Photo
     ↓
Comment
     ↓
Mark Done
```

Это один из важнейших UX flows продукта.

---

# 17. MVP Success Criteria

MVP можно считать успешным, если property manager способен:

```text
Create property
      ↓
Create task
      ↓
Assign worker
      ↓
Worker sees task
      ↓
Worker starts work
      ↓
Worker uploads photos
      ↓
Worker completes task
      ↓
Manager verifies result
```

без использования:

* WhatsApp для инструкций;
* Excel для task tracking;
* бумажных записей;
* отдельных фотографий в телефоне;
* звонка работнику только ради выяснения статуса.

---

# 18. Product Principle

Главная метрика Kanban-модуля — не количество функций.

Главный вопрос:

> **Может ли property manager открыть систему и за 30 секунд понять состояние работ по каждому объекту?**

Если функция не помогает ответить на этот вопрос или выполнить работу — она не должна попадать в MVP.

---

# 19. MVP Boundary

### Build now

```text
Property
   ↓
Task
   ↓
Assignment
   ↓
Kanban
   ↓
Work progress
   ↓
Comments / Photos
   ↓
Completion
```

### Build later

```text
Recurring maintenance
Task templates
Subtasks
Dependencies
Custom workflows
Notifications
Time tracking
Geolocation
Inspections
Material tracking
Expenses
Invoices
Contractor payments
Calendar
Automation
AI
Analytics
```

Архитектура должна позволять добавить эти модули позже, но MVP не должен реализовывать их заранее.
