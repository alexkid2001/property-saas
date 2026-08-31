# Week 1 MVP Specification

## Property Management SaaS — Foundation

**Version:** 1.0
**Scope:** Week 1 MVP
**Primary objective:** создать минимальный, но корректный foundation, на котором позже можно безопасно строить Projects, Kanban, Photos, Employees, Time Tracking, GPS, Reports и Billing.

---

# 1. Goal

Цель Week 1 — реализовать базовую multi-tenant структуру продукта, в которой пользователь может:

1. зарегистрироваться и войти в систему;
2. иметь профиль;
3. принадлежать к организации;
4. иметь одну из базовых ролей:

   * `owner`
   * `admin`
   * `employee`
5. работать только с данными своей организации;
6. создавать и управлять объектами недвижимости (`properties`) в пределах разрешений своей роли.

К концу Week 1 должна существовать работающая вертикальная цепочка:

**Sign up → Organization → User Profile → Role → Property CRUD → Authorization**

Week 1 считается успешной, если изолированность организаций и права доступа работают корректно.

---

# 2. Product Principles for Week 1

На этой стадии важнее корректная модель доступа, чем количество функций.

Основные принципы:

* каждый пользователь работает в контексте одной организации;
* данные одной организации никогда не должны быть доступны пользователю другой организации;
* роль пользователя определяет разрешённые действия;
* authorization должна применяться на backend;
* UI не считается механизмом безопасности;
* Property является первой бизнес-сущностью продукта;
* всё, что не требуется для Authentication / Profiles / Organizations / Roles / Property CRUD, откладывается.

---

# 3. Primary Actors

## Owner

Пользователь, который создаёт организацию.

В Week 1:

* автоматически получает роль `owner`;
* имеет полный доступ к properties своей организации;
* может просматривать основные данные организации;
* является главным пользователем организации.

## Admin

Пользователь организации с расширенными правами.

В Week 1:

* может просматривать properties;
* может создавать properties;
* может редактировать properties;
* может удалять properties.

Управление пользователями или ролями в Week 1 не реализуется.

## Employee

Обычный пользователь организации.

В Week 1:

* может видеть properties своей организации;
* может открывать details конкретного property;
* не может создавать, редактировать или удалять properties.

---

# 4. Core User Journey

Основной Week 1 flow:

1. Новый пользователь открывает Sign Up.
2. Вводит имя, email и password.
3. Создаёт аккаунт.
4. Создаёт свою Organization.
5. Автоматически становится `owner`.
6. Попадает на Property List.
7. Создаёт первый Property.
8. Видит Property в списке.
9. Может открыть Property Details.
10. Может отредактировать Property.
11. Может удалить Property.
12. После повторного login продолжает видеть данные своей Organization.

---

# 5. User Stories

## 5.1 Authentication

### AUTH-US-01 — Sign Up

**As a new user**
I want to create an account
so that I can access the application.

### Acceptance Criteria

* пользователь может зарегистрироваться с email и password;
* email обязателен;
* password обязателен;
* email должен быть валидного формата;
* два пользователя не могут иметь один и тот же email;
* после успешной регистрации пользователь считается authenticated;
* после регистрации пользователь должен пройти создание организации;
* ошибка регистрации должна быть показана пользователю понятным сообщением.

---

## AUTH-US-02 — Login

**As a registered user**
I want to log in
so that I can access my organization.

### Acceptance Criteria

* пользователь может войти через email + password;
* при корректных credentials пользователь получает доступ к приложению;
* при неправильных credentials login отклоняется;
* пользователь не должен видеть protected pages без authentication;
* после login пользователь попадает на Property List.

---

## AUTH-US-03 — Logout

**As an authenticated user**
I want to log out
so that my session is terminated.

### Acceptance Criteria

* logout завершает текущую authenticated session;
* protected pages после logout недоступны;
* пользователь возвращается на Login page.

---

# 6. User Profile

## PROFILE-US-01 — View Own Profile

**As a user**
I want to see my profile
so that I can confirm my account information.

### Acceptance Criteria

Profile должен отображать:

* full name;
* email;
* organization name;
* current role.

---

## PROFILE-US-02 — Edit Own Name

**As a user**
I want to edit my name
so that my profile information remains correct.

### Acceptance Criteria

* пользователь может менять только своё имя;
* email нельзя менять в Week 1;
* organization нельзя менять из Profile;
* role нельзя менять из Profile;
* пустое имя не принимается;
* изменения сохраняются после refresh/login.

---

# 7. Organization

## ORG-US-01 — Create Organization

**As a newly registered user**
I want to create an organization
so that I can start using the SaaS.

### Acceptance Criteria

* пользователь без Organization должен пройти Organization Setup;
* organization name обязателен;
* при успешном создании Organization пользователь автоматически:

  * связывается с Organization;
  * получает роль `owner`;
* после этого пользователь получает доступ к Property List.

---

## ORG-US-02 — View Organization

**As a user**
I want to see basic organization information
so that I know which company/account I am currently using.

### Acceptance Criteria

Отображаются:

* organization name;
* current user's role.

Дополнительные company settings в Week 1 отсутствуют.

---

# 8. Property

Property — первая business entity приложения.

## PROPERTY-US-01 — View Property List

**As a user**
I want to see properties belonging to my organization
so that I can access company-managed locations.

### Acceptance Criteria

* пользователь видит только properties своей Organization;
* properties других организаций никогда не возвращаются backend;
* список может быть пустым;
* для каждой записи отображается минимум:

  * property name;
  * address;
* клик по property открывает Property Details.

---

## PROPERTY-US-02 — View Property Details

**As a user**
I want to open a property
so that I can see its information.

### Acceptance Criteria

Страница показывает:

* property name;
* address line;
* city;
* province/state;
* postal/ZIP code;
* optional notes.

Property должен принадлежать Organization текущего пользователя.

---

## PROPERTY-US-03 — Create Property

**As an owner or admin**
I want to create a property
so that the company can track it.

### Acceptance Criteria

Только:

* owner;
* admin

могут создавать property.

Обязательные поля:

* property name;
* address line;
* city;
* province/state;
* postal/ZIP code.

Optional:

* notes.

После успешного создания:

* property принадлежит Organization текущего пользователя;
* property появляется в Property List;
* пользователь может открыть Property Details.

Employee не может создать Property.

---

## PROPERTY-US-04 — Edit Property

**As an owner or admin**
I want to edit property information
so that the data remains current.

### Acceptance Criteria

Owner/Admin могут изменять:

* property name;
* address line;
* city;
* province/state;
* postal/ZIP code;
* notes.

Employee:

* не видит Edit action;
* backend также отклоняет попытку редактирования.

Пользователь никогда не может изменить `organization_id` property.

---

## PROPERTY-US-05 — Delete Property

**As an owner or admin**
I want to remove a property
so that obsolete properties are no longer displayed.

### Acceptance Criteria

* delete доступен только Owner/Admin;
* пользователь должен подтвердить delete;
* после удаления property больше не отображается в списке;
* попытка удалить property другой Organization должна быть отклонена;
* Employee delete недоступен.

Поскольку зависимых сущностей Week 1 ещё нет, сложная логика удаления не требуется.

---

# 9. Entities

## 9.1 User

Represents authentication identity.

Required conceptual attributes:

| Field      | Required | Description                |
| ---------- | -------: | -------------------------- |
| id         |      Yes | Unique user identifier     |
| email      |      Yes | Unique login email         |
| created_at |      Yes | Account creation timestamp |

Password хранится/обрабатывается authentication layer и не является частью публичного User DTO.

---

# 9.2 User Profile

| Field           |             Required | Description                |
| --------------- | -------------------: | -------------------------- |
| id              |                  Yes | Profile identifier         |
| user_id         |                  Yes | Related authenticated user |
| full_name       |                  Yes | User display name          |
| organization_id | Yes after onboarding | User's organization        |
| role            | Yes after onboarding | owner/admin/employee       |
| created_at      |                  Yes | Creation timestamp         |
| updated_at      |                  Yes | Last update                |

---

# 9.3 Organization

| Field      | Required | Description                    |
| ---------- | -------: | ------------------------------ |
| id         |      Yes | Unique organization identifier |
| name       |      Yes | Organization name              |
| created_at |      Yes | Creation timestamp             |
| updated_at |      Yes | Last update                    |

No billing data, address, logo, phone number or settings are required Week 1.

---

# 9.4 Property

| Field           | Required | Description                |
| --------------- | -------: | -------------------------- |
| id              |      Yes | Unique property identifier |
| organization_id |      Yes | Owning Organization        |
| name            |      Yes | Property name / identifier |
| address_line    |      Yes | Street address             |
| city            |      Yes | City                       |
| region          |      Yes | Province / State           |
| postal_code     |      Yes | Postal / ZIP code          |
| notes           |       No | Free-text notes            |
| created_at      |      Yes | Creation timestamp         |
| updated_at      |      Yes | Last update                |

---

# 10. Entity Relationships

Conceptual relationships:

```text
Organization
    |
    | 1
    |
    +------< User Profiles
    |
    +------< Properties
```

Each User Profile belongs to exactly one Organization after onboarding.

Each Property belongs to exactly one Organization.

For Week 1:

**one user = one organization**

Multi-organization membership is explicitly deferred.

---

# 11. Permissions Matrix

| Action                | Owner | Admin | Employee |
| --------------------- | :---: | :---: | :------: |
| Login                 |   ✓   |   ✓   |     ✓    |
| Logout                |   ✓   |   ✓   |     ✓    |
| View own profile      |   ✓   |   ✓   |     ✓    |
| Edit own name         |   ✓   |   ✓   |     ✓    |
| View organization     |   ✓   |   ✓   |     ✓    |
| Edit organization     |   —   |   —   |     —    |
| View property list    |   ✓   |   ✓   |     ✓    |
| View property details |   ✓   |   ✓   |     ✓    |
| Create property       |   ✓   |   ✓   |     —    |
| Edit property         |   ✓   |   ✓   |     —    |
| Delete property       |   ✓   |   ✓   |     —    |
| Manage users          |   —   |   —   |     —    |
| Change roles          |   —   |   —   |     —    |
| Invite employees      |   —   |   —   |     —    |

Important distinction:

`owner` exists already because ownership must be represented correctly from day one.

However, Week 1 **does not yet implement Owner-specific organization management features**.

Therefore, concerning Property CRUD, `owner` and `admin` currently have identical permissions.

---

# 12. Business Rules

## BR-01 — Organization Isolation

Every business record must belong to an Organization.

Property requests must always be scoped to the authenticated user's Organization.

Backend must never trust an `organization_id` supplied by the frontend as proof of access.

---

## BR-02 — One Organization Per User

For Week 1 a User Profile belongs to exactly one Organization.

Users cannot:

* switch organizations;
* belong to multiple organizations;
* create additional organizations.

---

## BR-03 — Organization Owner

The user creating an Organization becomes its Owner automatically.

Role:

```text
owner
```

cannot be selected manually during onboarding.

---

## BR-04 — Roles

Only three valid values exist:

```text
owner
admin
employee
```

No custom roles.

No permission editor.

No role hierarchy configuration.

---

## BR-05 — Role Assignment

Because User Management is outside Week 1:

* first organization creator becomes Owner;
* no UI exists to create Admin or Employee accounts;
* backend/data model must still recognize all three roles.

Creating/inviting additional users is deferred.

This means Week 1 production flow realistically creates only Owner accounts.

Admin/Employee authorization should still be testable through seeded/test users.

---

## BR-06 — Property Ownership

Every Property belongs to exactly one Organization.

Property cannot exist without Organization.

Property cannot be moved between Organizations.

---

## BR-07 — Authorization

Permissions must be enforced server-side.

Hiding buttons in frontend is not sufficient.

For example:

Employee manually sending an Edit Property request must receive authorization failure.

---

## BR-08 — Property Name

Property name is mandatory.

Examples:

* `12 Water Street`
* `Smith Residence`
* `Downtown Rental`
* `Project House #3`

Property name does not have to be globally unique.

Multiple organizations may use identical names.

Within one organization duplicate names are permitted in Week 1.

---

## BR-09 — Address

Address fields are treated as plain business data in Week 1.

No:

* Google Maps validation;
* geocoding;
* autocomplete;
* GPS coordinates.

---

## BR-10 — Deletion

Property deletion can be permanent in Week 1 because no dependent modules exist yet.

Soft delete / archive behavior is deferred.

However, API behavior should make it possible to replace deletion semantics later without changing the Property identity model.

---

# 13. Edge Cases

## Authentication

### Duplicate email

User attempts registration using existing email.

Expected:

* registration rejected;
* existing account unchanged;
* clear error displayed.

---

### Invalid credentials

Expected:

* login rejected;
* no information should reveal whether email or password specifically was incorrect.

Generic message preferred:

`Invalid email or password.`

---

### Unauthenticated access

User manually opens:

```text
/properties
/properties/:id
/profile
```

Expected:

* access rejected;
* redirected to Login.

---

# 14. Organization Edge Cases

## User authenticated but Organization missing

Possible after interrupted onboarding.

Expected:

* user is redirected to Organization Setup;
* business pages unavailable.

---

## Empty organization name

Expected:

* validation failure.

---

## Organization name duplicate

Allowed in Week 1.

Organization names are not identifiers.

---

# 15. Property Edge Cases

## Empty Property List

Expected:

Display empty state such as:

`No properties yet.`

For Owner/Admin:

`Create your first property.`

Employee gets no Create CTA.

---

## Missing required field

Expected:

* Create/Update rejected;
* validation error mapped to relevant field;
* no partial Property created.

---

## Property not found

Request:

```text
GET /properties/{unknown-id}
```

Expected:

`404 Not Found`

---

## Property belongs to another Organization

Current user manually requests foreign Property ID.

Expected:

response should behave as if the Property is unavailable.

Recommended response:

`404 Not Found`

rather than exposing that a valid Property exists in another tenant.

---

## Employee sends Create request manually

Expected:

`403 Forbidden`

---

## Employee sends Update request manually

Expected:

`403 Forbidden`

---

## Employee sends Delete request manually

Expected:

`403 Forbidden`

---

## Owner/Admin modifies organization_id in request

Expected:

* backend ignores or rejects field;
* Property remains attached to original/current Organization.

Frontend should not need to submit `organization_id`.

---

## Extremely long field values

Backend must enforce reasonable maximum lengths.

Recommended product limits:

| Field             |        Max |
| ----------------- | ---------: |
| property name     |  150 chars |
| address line      |  200 chars |
| city              |  100 chars |
| region            |  100 chars |
| postal code       |   20 chars |
| notes             | 2000 chars |
| full name         |  150 chars |
| organization name |  150 chars |

---

## Whitespace-only input

Values such as:

```text
"     "
```

must be treated as empty for required fields.

---

# 16. Pages / Screens

Week 1 should remain intentionally small.

Required pages:

## Public

### `/login`

Contains:

* email;
* password;
* Login button;
* link to Sign Up.

---

### `/signup`

Contains:

* full name;
* email;
* password;
* Sign Up button;
* link to Login.

---

## Onboarding

### `/setup-organization`

Contains:

* organization name;
* Create Organization button.

Only available when authenticated user does not yet have an Organization.

---

## Protected App

### `/properties`

Primary Week 1 landing page.

Contains:

* page title;
* Property List;
* empty state;
* Create Property CTA for Owner/Admin;
* account/profile access;
* logout.

---

### `/properties/new`

Owner/Admin only.

Fields:

* property name;
* address line;
* city;
* province/state;
* postal/ZIP code;
* notes.

Actions:

* Save;
* Cancel.

---

### `/properties/:id`

Available to all roles within same Organization.

Displays Property information.

Owner/Admin additionally see:

* Edit;
* Delete.

Employee sees read-only view.

---

### `/properties/:id/edit`

Owner/Admin only.

Contains existing property data and Save/Cancel actions.

---

### `/profile`

Displays:

* full name;
* email;
* organization name;
* role.

Allows:

* editing full name;
* logout.

No password/account management in Week 1.

---

# 17. Navigation

Week 1 navigation should be minimal.

Required entries:

```text
Properties
Profile
Logout
```

No placeholder menu entries for future modules.

Do not display:

```text
Projects
Tasks
Employees
Photos
Reports
Billing
Time Tracking
```

Empty future navigation creates unnecessary UX noise and implies unsupported functionality.

---

# 18. Backend / API Requirements

This section describes required backend behaviour, **not implementation architecture**.

Exact REST/GraphQL/framework choice is outside this specification.

The backend must provide capabilities equivalent to the following.

---

# 19. Authentication API Behaviour

Required operations:

```text
Sign Up
Login
Logout
Get Current User
```

Current user response must contain enough information for the application to determine:

* user identity;
* profile;
* organization;
* role.

Sensitive authentication data must never be returned.

---

# 20. Profile API Behaviour

Required operations:

```text
Get current profile
Update current profile
```

Update permitted only for:

```text
full_name
```

Client must not be allowed to modify through Profile endpoint:

```text
role
organization_id
email
user_id
```

---

# 21. Organization API Behaviour

Required:

```text
Create organization during onboarding
Get current organization
```

Organization creation must automatically:

1. create Organization;
2. associate current User Profile;
3. assign `owner`.

This should behave as one logical business operation.

Application must not leave normal successful onboarding in a state where:

```text
organization created
but
user has no organization/role
```

---

# 22. Property API Behaviour

Minimum required operations:

```text
GET    /properties
GET    /properties/:id
POST   /properties
PATCH  /properties/:id
DELETE /properties/:id
```

Equivalent non-REST interface is acceptable.

---

## GET Properties

Returns only Properties belonging to current user's Organization.

Frontend must not supply organization filtering as an authorization mechanism.

---

## GET Property

Returns Property only if it belongs to current user's Organization.

Otherwise:

```text
404
```

---

## CREATE Property

Allowed roles:

```text
owner
admin
```

Backend derives Organization from current authenticated user.

Payload must not control organization ownership.

---

## UPDATE Property

Allowed roles:

```text
owner
admin
```

Only editable business fields can be updated.

Fields such as:

```text
id
organization_id
created_at
```

must not be client-editable.

---

## DELETE Property

Allowed roles:

```text
owner
admin
```

Property must belong to current Organization.

---

# 23. API Error Behaviour

Backend should distinguish at minimum:

| Situation                                 | Expected                     |
| ----------------------------------------- | ---------------------------- |
| Unauthenticated                           | 401                          |
| Authenticated but insufficient permission | 403                          |
| Entity unavailable/not visible            | 404                          |
| Validation error                          | 400/422                      |
| Duplicate account email                   | validation/conflict response |
| Unexpected server error                   | 500                          |

Error responses should have stable machine-readable information so frontend does not depend on arbitrary message strings.

Conceptually:

```text
code
message
fieldErrors (optional)
```

Exact implementation is developer-defined.

---

# 24. Validation Requirements

Validation must exist backend-side even when frontend validates inputs.

Backend is authoritative.

Minimum validation:

### User

```text
full_name: required
email: required, valid email
password: required
```

Password complexity policy should rely on the chosen authentication provider/default security requirements rather than creating custom Week 1 rules.

---

### Organization

```text
name:
required
trimmed
1–150 characters
```

---

### Property

```text
name:
required
trimmed
1–150

address_line:
required
trimmed
1–200

city:
required
trimmed
1–100

region:
required
trimmed
1–100

postal_code:
required
trimmed
1–20

notes:
optional
max 2000
```

No country-specific postal validation Week 1.

---

# 25. Data Isolation Requirements

This is a **release-critical requirement**.

Consider two organizations:

```text
Organization A
Organization B
```

and users:

```text
User A → Organization A
User B → Organization B
```

User A must not be able to:

```text
GET Property B
UPDATE Property B
DELETE Property B
list Property B
```

even if User A somehow knows Property B's ID.

The same principle must apply to all future tenant-owned entities.

A failure here should block Week 1 completion.

---

# 26. Authorization Requirements

Every protected backend action should conceptually evaluate:

```text
1. Is the request authenticated?
2. Does the user have a valid profile?
3. Does the user belong to an organization?
4. Does the requested entity belong to that organization?
5. Does the user's role permit this action?
```

Frontend visibility checks are only UX convenience.

---

# 27. Required Empty / Loading / Error States

Pages that fetch data need three basic states:

### Loading

User should not see stale or misleading content.

### Empty

Example Property List:

```text
No properties yet.
```

### Error

User gets understandable feedback if request fails.

No advanced notification system is required.

Simple inline error / message is sufficient.

---

# 28. Minimum Audit Fields

All core business entities should contain:

```text
created_at
updated_at
```

No audit log is required Week 1.

No `created_by` / `updated_by` requirement unless developer can add it trivially without expanding scope.

It should not delay Week 1.

---

# 29. Explicitly OUT OF SCOPE

The following functionality must **not** be implemented during Week 1.

## Projects

No:

* renovation project creation;
* project stages;
* project budgets;
* project status;
* project-property relationship.

---

## Kanban / Tasks

No:

* boards;
* columns;
* cards;
* assignments;
* due dates;
* task status;
* comments.

---

## Photos / Files

No:

* photo upload;
* galleries;
* attachments;
* file storage.

---

## Employee Management

No:

* employee directory;
* invitations;
* onboarding employees;
* employee CRUD;
* employment details.

---

## Advanced Role Management

No:

* custom roles;
* permissions editor;
* role creation;
* assigning roles through UI;
* changing owner;
* transferring ownership.

---

## Multi-organization Support

No:

* organization switching;
* multiple organization memberships;
* cross-company users.

---

## Time Tracking

No:

* clock in/out;
* timesheets;
* timers;
* labor hours.

---

## GPS

No:

* location permission;
* GPS check-in;
* geofencing;
* employee location tracking;
* maps.

---

## Reports

No:

* dashboards;
* metrics;
* charts;
* exports;
* PDF/Excel reports.

---

## Billing

No:

* subscription;
* Stripe;
* invoices;
* plans;
* trials;
* usage limits.

---

## Property Enhancements

No:

* owners/tenants;
* units;
* rooms;
* contacts;
* budgets;
* renovation history;
* property photos;
* custom fields;
* tags;
* map location;
* property status;
* documents;
* search;
* filters;
* sorting beyond trivial UI defaults.

---

## Account Management

No:

* forgot password flow;
* change email;
* change password page;
* account deletion;
* MFA;
* social login.

These can rely on authentication-provider defaults later.

---

## Organization Settings

No:

* organization logo;
* company address;
* phone;
* timezone;
* branding;
* organization deletion;
* ownership transfer.

---

## Collaboration

No:

* invitations;
* notifications;
* comments;
* chat;
* mentions;
* activity feed.

---

# 30. Developer Must NOT Generalize Prematurely

Week 1 should not introduce speculative abstractions for future modules.

Do not build:

```text
generic Resource system
generic Permission Builder
generic Workflow engine
generic Attachment system
generic Activity framework
generic Custom Fields engine
generic Address framework
generic Organization hierarchy
```

unless required by the implementation itself.

The objective is a clean foundation, not a framework for hypothetical future requirements.

---

# 31. Critical Test Scenarios

Before Week 1 can be accepted, these scenarios must work.

## Scenario 1 — New company

```text
Sign Up
→ Create Organization
→ Become Owner
→ Create Property
→ View Property
→ Edit Property
→ Logout
→ Login
→ Property still exists
```

Expected: success.

---

## Scenario 2 — Employee read-only

Given:

```text
Employee User
Property belonging to same Organization
```

Employee:

```text
can list property ✓
can view property ✓
cannot create property ✓
cannot edit property ✓
cannot delete property ✓
```

---

## Scenario 3 — Cross-organization access

Given:

```text
Owner A → Organization A
Owner B → Organization B
Property B → Organization B
```

Owner A tries:

```text
GET Property B
PATCH Property B
DELETE Property B
```

All must fail.

---

## Scenario 4 — Manipulated client

Owner/Admin submits:

```text
organization_id = another organization
```

when creating/updating Property.

Expected:

Client input cannot transfer ownership.

---

## Scenario 5 — Interrupted onboarding

User has account but no Organization.

User logs in.

Expected:

```text
redirect → Organization Setup
```

Property screens unavailable.

---

# 32. Definition of Done

Week 1 is complete only if all of the following are true:

* [ ] New user can Sign Up.
* [ ] Existing user can Login.
* [ ] Authenticated user can Logout.
* [ ] New user can create Organization.
* [ ] Organization creator automatically becomes Owner.
* [ ] User can view own Profile.
* [ ] User can update own name.
* [ ] User can see own Organization information.
* [ ] Owner can create Property.
* [ ] Owner can list Properties.
* [ ] Owner can view Property.
* [ ] Owner can edit Property.
* [ ] Owner can delete Property.
* [ ] Admin has same Property CRUD permissions as Owner.
* [ ] Employee has Property read-only permission.
* [ ] Unauthorized routes are protected.
* [ ] Backend enforces roles.
* [ ] Backend enforces Organization ownership.
* [ ] Cross-organization Property access is impossible.
* [ ] Required fields are validated server-side.
* [ ] Invalid API requests return predictable errors.
* [ ] Empty Property state works.
* [ ] Refresh does not lose persisted data.
* [ ] Logout invalidates access to protected pages.
* [ ] No out-of-scope modules have been added.

---

# 33. Priority Classification

## P0 — Release blocker

Must work:

```text
Authentication
Organization creation
Owner assignment
Profile
Property CRUD
Role authorization
Organization isolation
Backend validation
```

Any security failure involving cross-organization access is automatically P0.

---

## P1 — Required UX

Should work before Week 1 closes:

```text
loading states
empty Property state
validation messages
delete confirmation
basic navigation
```

---

## P2 — Can wait

Do not delay Week 1 for:

```text
polished UI
advanced address validation
advanced password UX
animations
sorting
filters
search
audit trail
additional organization settings
```

---

# 34. Product Owner Notes for the Senior Developer

There are three areas where I would reject unnecessary complexity during Week 1.

**First: do not build user management yet.**
Although we define `owner`, `admin` and `employee`, implementing invitations, employee CRUD and role administration would turn Week 1 into an identity-management sprint. For now, Owner is created through normal onboarding; Admin/Employee can exist as test/seed accounts for permission verification.

**Second: do not over-design Property.**
Property currently represents a physical location managed by the company. We intentionally do not decide yet whether future Renovation Projects, Units, Tenants, Customers or Jobs will attach directly to Property. Those decisions belong to later product discovery.

**Third: tenant isolation is more important than UI completeness.**
If we finish Week 1 with a beautiful Property screen but it is possible to obtain another organization's Property by changing an ID, Week 1 has failed.

The foundation should therefore optimize for one invariant:

> An authenticated user operates inside exactly one Organization, and every organization-owned business object is accessible only within that Organization.

That invariant is what later modules should inherit.
