# FamilyTree database

This is a source-grounded ERD snapshot of prisma/schema.prisma, split by domain for readability. Shared identity and family-space tables repeat where a domain needs them.

**Schema coverage:** 69 models, 21 applied migrations, and 113+ foreign-key relationships (see `prisma/schema.prisma` for authoritative definitions). Fields show database types, PK/FK/UK markers, and nullability.

> **Linux case-sensitive MySQL/MariaDB (`lower_case_table_names=0`) note:** Earlier applied migrations contain mixed-case table references (e.g., `FamilyEvent`/`familyevent`, `EmergencyBridgeCard`/`emergencybridgecard`) masked on Windows XAMPP (`lower_case_table_names=1`). Do **not** alter applied migration checksums. For fresh Linux installations, execute `prisma/linux-deploy/schema-bootstrap.sql` (generated and checked by `node scripts/generate-linux-bootstrap-sql.mjs --verify-replay` with zero case mismatches) and mark each folder under `prisma/migrations/` as applied via `npx prisma migrate resolve --applied <migration_name>`.

> This is a schema diagram, not a copy of database rows. prisma/schema.prisma remains authoritative if this generated snapshot becomes stale.

### Identity, Family Space, and Tree

```mermaid
erDiagram
  User {
    varchar id PK "varchar(36); required"
    varchar email UK "varchar(254); required"
    varchar displayName "varchar(120); required"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
    datetime emailVerifiedAt "datetime; optional"
    boolean emailVerified "boolean; required"
    varchar image "varchar(2048); optional"
    date dateOfBirth "date; optional"
  }
  UserSettings {
    varchar userId PK, FK "varchar(36); required"
    boolean familyInvitationAlerts "boolean; required"
    boolean familyReviewAlerts "boolean; required"
    int revision "int; required"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  UserProfile {
    varchar userId PK, FK "varchar(36); required"
    varchar bio "varchar(500); optional"
    varchar location "varchar(120); optional"
    varchar occupation "varchar(120); optional"
    varchar education "varchar(160); optional"
    varchar phone "varchar(40); optional"
    boolean visibleToFamily "boolean; required"
    boolean showBirthday "boolean; required"
    boolean showContact "boolean; required"
    boolean kycVerified "boolean; required"
    int trustPoints "int; required"
    varchar verifiedTier "varchar(16); required"
    int revision "int; required"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  ProfileImage {
    varchar id PK "varchar(36); required"
    varchar userId FK "varchar(36); required"
    varchar kind "varchar(6); required"
    varchar contentType "varchar(20); required"
    longblob data "longblob; required"
    datetime updatedAt "datetime; required"
  }
  AuthSession {
    varchar id PK "varchar(36); required"
    varchar userId FK "varchar(36); required"
    varchar token UK "varchar(255); required"
    datetime expiresAt "datetime; required"
    varchar ipAddress "varchar(45); optional"
    varchar userAgent "varchar(512); optional"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  AuthAccount {
    varchar id PK "varchar(36); required"
    varchar userId FK "varchar(36); required"
    varchar accountId "varchar(255); required"
    varchar providerId "varchar(100); required"
    text accessToken "text; optional"
    text refreshToken "text; optional"
    datetime accessTokenExpiresAt "datetime; optional"
    datetime refreshTokenExpiresAt "datetime; optional"
    text scope "text; optional"
    text idToken "text; optional"
    varchar password "varchar(255); optional"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  AuthVerification {
    varchar id PK "varchar(36); required"
    varchar identifier "varchar(255); required"
    text value "text; required"
    datetime expiresAt "datetime; required"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  AuthRateLimit {
    varchar id PK "varchar(36); required"
    varchar key UK "varchar(255); required"
    int count "int; required"
    bigint lastRequest "bigint; required"
  }
  FamilySpace {
    varchar id PK "varchar(36); required"
    varchar name "varchar(80); required"
    varchar lang "varchar(2); required"
    varchar ownerId FK "varchar(36); required"
    int graphRevision "int; required"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  Membership {
    varchar id PK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar userId FK "varchar(36); required"
    membershiprole role "membershiprole; required"
    membershipstatus status "membershipstatus; required"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  Person {
    varchar id PK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar linkedUserId FK "varchar(36); optional"
    varchar createdById FK "varchar(36); optional"
    varchar uid "varchar(64); optional"
    varchar name "varchar(120); required"
    varchar gender "varchar(16); optional"
    varchar lang "varchar(2); required"
    personstatus status "personstatus; required"
    personvisibility visibility "personvisibility; required"
    int birthYear "int; optional"
    int deathYear "int; optional"
    varchar biography "varchar(500); optional"
    varchar mergedIntoId FK "varchar(36); optional"
    int revision "int; required"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  Relationship {
    varchar id PK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar fromPersonId FK "varchar(36); required"
    varchar toPersonId FK "varchar(36); required"
    relationshiptype type "relationshiptype; required"
    datetime createdAt "datetime; required"
  }
  Invitation {
    varchar id PK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    char codeHash UK "char(64); required"
    varchar targetUserId FK "varchar(36); required"
    varchar sentById FK "varchar(36); optional"
    invitationstatus status "invitationstatus; required"
    datetime expiresAt "datetime; required"
    datetime usedAt "datetime; optional"
    datetime createdAt "datetime; required"
  }
  JoinAttemptBucket {
    varchar userId PK, FK "varchar(36); required"
    int attempts "int; required"
    datetime windowStartedAt "datetime; required"
  }
  PersonClaim {
    varchar id PK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar personId FK "varchar(36); required"
    varchar userId FK "varchar(36); required"
    reviewstatus status "reviewstatus; required"
    varchar reviewedById FK "varchar(36); optional"
    datetime createdAt "datetime; required"
    datetime reviewedAt "datetime; optional"
  }
  RelationshipProposal {
    varchar id PK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar fromPersonId FK "varchar(36); required"
    varchar toPersonId FK "varchar(36); required"
    relationshiptype type "relationshiptype; required"
    proposaloperation operation "proposaloperation; required"
    varchar replacesId "varchar(36); optional"
    int baseRevision "int; required"
    reviewstatus status "reviewstatus; required"
    varchar proposedById FK "varchar(36); optional"
    varchar reviewedById FK "varchar(36); optional"
    datetime createdAt "datetime; required"
    datetime reviewedAt "datetime; optional"
  }
  AuditEvent {
    varchar id PK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar actorId FK "varchar(36); optional"
    varchar action "varchar(80); required"
    json detail "json; optional"
    datetime createdAt "datetime; required"
  }
  Notification {
    varchar id PK "varchar(36); required"
    varchar recipientId FK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar kind "varchar(40); required"
    varchar subjectId "varchar(36); optional"
    boolean actionRequired "boolean; required"
    datetime readAt "datetime; optional"
    datetime resolvedAt "datetime; optional"
    datetime expiresAt "datetime; optional"
    datetime createdAt "datetime; required"
  }
  User ||--o| UserSettings : user
  User ||--o| UserProfile : user
  User ||--o{ ProfileImage : user
  User ||--o{ AuthSession : user
  User ||--o{ AuthAccount : user
  User ||--o{ FamilySpace : owner
  FamilySpace ||--o{ Membership : space
  User ||--o{ Membership : user
  FamilySpace ||--o{ Person : space
  User o|--o{ Person : linkedUser
  User o|--o{ Person : createdBy
  Person o|--o| Person : mergedInto (spaceId+mergedIntoId)
  FamilySpace ||--o{ Relationship : space
  Person ||--o{ Relationship : fromPerson (spaceId+fromPersonId)
  Person ||--o{ Relationship : toPerson (spaceId+toPersonId)
  FamilySpace ||--o{ Invitation : space
  User ||--o{ Invitation : targetUser
  User o|--o{ Invitation : sentBy
  User ||--o| JoinAttemptBucket : user
  FamilySpace ||--o{ PersonClaim : space
  Person ||--o{ PersonClaim : person (spaceId+personId)
  User ||--o{ PersonClaim : user
  User o|--o{ PersonClaim : reviewedBy
  FamilySpace ||--o{ RelationshipProposal : space
  User o|--o{ RelationshipProposal : proposedBy
  User o|--o{ RelationshipProposal : reviewedBy
  Person ||--o{ RelationshipProposal : fromPerson (spaceId+fromPersonId)
  Person ||--o{ RelationshipProposal : toPerson (spaceId+toPersonId)
  FamilySpace ||--o{ AuditEvent : space
  User o|--o{ AuditEvent : actor
  User ||--o{ Notification : recipient
  FamilySpace ||--o{ Notification : space
```

### Social, Communication, and Events

```mermaid
erDiagram
  User {
    varchar id PK "varchar(36); required"
    varchar email UK "varchar(254); required"
    varchar displayName "varchar(120); required"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
    datetime emailVerifiedAt "datetime; optional"
    boolean emailVerified "boolean; required"
    varchar image "varchar(2048); optional"
    date dateOfBirth "date; optional"
  }
  FamilySpace {
    varchar id PK "varchar(36); required"
    varchar name "varchar(80); required"
    varchar lang "varchar(2); required"
    varchar ownerId FK "varchar(36); required"
    int graphRevision "int; required"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  Membership {
    varchar id PK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar userId FK "varchar(36); required"
    membershiprole role "membershiprole; required"
    membershipstatus status "membershipstatus; required"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  Notification {
    varchar id PK "varchar(36); required"
    varchar recipientId FK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar kind "varchar(40); required"
    varchar subjectId "varchar(36); optional"
    boolean actionRequired "boolean; required"
    datetime readAt "datetime; optional"
    datetime resolvedAt "datetime; optional"
    datetime expiresAt "datetime; optional"
    datetime createdAt "datetime; required"
  }
  ChatThread {
    varchar id PK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    chatkind kind "chatkind; required"
    varchar title "varchar(80); optional"
    varchar roomMode "varchar(16); optional"
    varchar roomMediaUrl "varchar(500); optional"
    char directKey UK "char(64); optional"
    varchar createdById FK "varchar(36); optional"
    datetime lastMessageAt "datetime; optional"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  ChatParticipant {
    varchar threadId PK, FK "varchar(36); required"
    varchar userId PK, FK "varchar(36); required"
    boolean active "boolean; required"
    boolean pinned "boolean; required"
    boolean muted "boolean; required"
    boolean archived "boolean; required"
    datetime lastReadAt "datetime; optional"
    varchar lastReadMessageId "varchar(36); optional"
    datetime joinedAt "datetime; required"
    datetime leftAt "datetime; optional"
  }
  ChatMessage {
    varchar id PK "varchar(36); required"
    varchar threadId FK "varchar(36); required"
    varchar senderId FK "varchar(36); required"
    varchar kind "varchar(16); required"
    text body "text; optional"
    boolean isKeepsake "boolean; required"
    datetime createdAt "datetime; required"
    datetime editedAt "datetime; optional"
    datetime deletedAt "datetime; optional"
  }
  ChatSendBucket {
    varchar userId PK, FK "varchar(36); required"
    int sentCount "int; required"
    datetime windowStartedAt "datetime; required"
  }
  FamilyEvent {
    varchar id PK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar organizerId FK "varchar(36); required"
    varchar name "varchar(120); required"
    varchar category "varchar(32); required"
    varchar mode "varchar(16); required"
    text description "text; optional"
    datetime startAt "datetime; required"
    datetime endAt "datetime; required"
    varchar location "varchar(200); optional"
    boolean allDay "boolean; required"
    varchar visibility "varchar(24); required"
    varchar reminder "varchar(24); required"
    varchar recurrence "varchar(24); required"
    int budget "int; required"
    longtext coverUrl "longtext; optional"
    json photosJson "json; optional"
    json agendaJson "json; optional"
    json announcementsJson "json; optional"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  EventGuest {
    varchar id PK "varchar(36); required"
    varchar eventId FK "varchar(36); required"
    varchar personId "varchar(36); optional"
    varchar userId "varchar(36); optional"
    varchar guestName "varchar(120); required"
    varchar rsvp "varchar(16); required"
    int partySize "int; required"
    datetime updatedAt "datetime; required"
  }
  EventTask {
    varchar id PK "varchar(36); required"
    varchar eventId FK "varchar(36); required"
    varchar title "varchar(200); required"
    varchar assigneeName "varchar(120); required"
    varchar dueDate "varchar(16); optional"
    varchar priority "varchar(16); required"
    boolean done "boolean; required"
    datetime createdAt "datetime; required"
  }
  EventExpense {
    varchar id PK "varchar(36); required"
    varchar eventId FK "varchar(36); required"
    varchar name "varchar(160); required"
    varchar category "varchar(32); required"
    int amount "int; required"
    varchar paidByName "varchar(120); required"
    varchar status "varchar(16); required"
    datetime createdAt "datetime; required"
  }
  EventContribution {
    varchar id PK "varchar(36); required"
    varchar eventId FK "varchar(36); required"
    varchar memberName "varchar(120); required"
    int amount "int; required"
    varchar status "varchar(16); required"
    datetime createdAt "datetime; required"
  }
  EventPoll {
    varchar id PK "varchar(36); required"
    varchar eventId FK "varchar(36); required"
    varchar question "varchar(240); required"
    json optionsJson "json; required"
    json voterIdsJson "json; required"
    boolean closed "boolean; required"
    datetime createdAt "datetime; required"
  }
  EventComment {
    varchar id PK "varchar(36); required"
    varchar eventId FK "varchar(36); required"
    varchar authorId FK "varchar(36); required"
    text text "text; required"
    datetime createdAt "datetime; required"
  }
  SocialPost {
    varchar id PK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar authorId FK "varchar(36); required"
    text content "text; required"
    longtext imageUrl "longtext; optional"
    varchar category "varchar(32); required"
    varchar visibility "varchar(24); required"
    boolean sharedToProfile "boolean; required"
    varchar sharedFromPostId "varchar(36); optional"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  SocialComment {
    varchar id PK "varchar(36); required"
    varchar postId FK "varchar(36); required"
    varchar authorId FK "varchar(36); required"
    text text "text; required"
    datetime createdAt "datetime; required"
  }
  SocialReaction {
    varchar id PK "varchar(36); required"
    varchar postId FK "varchar(36); required"
    varchar userId FK "varchar(36); required"
    varchar kind "varchar(16); required"
    datetime createdAt "datetime; required"
  }
  FriendConnection {
    varchar id PK "varchar(36); required"
    varchar requesterId FK "varchar(36); required"
    varchar addresseeId FK "varchar(36); required"
    friendstatus status "friendstatus; required"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  CelebrationWish {
    varchar id PK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar fromUserId FK "varchar(36); required"
    varchar targetPersonId "varchar(36); optional"
    varchar targetName "varchar(120); required"
    varchar kind "varchar(24); required"
    text message "text; required"
    datetime createdAt "datetime; required"
  }
  User ||--o{ FamilySpace : owner
  FamilySpace ||--o{ Membership : space
  User ||--o{ Membership : user
  User ||--o{ Notification : recipient
  FamilySpace ||--o{ Notification : space
  FamilySpace ||--o{ ChatThread : space
  User o|--o{ ChatThread : createdBy
  ChatThread ||--o{ ChatParticipant : thread
  User ||--o{ ChatParticipant : user
  ChatThread ||--o{ ChatMessage : thread
  User ||--o{ ChatMessage : sender
  User ||--o| ChatSendBucket : user
  FamilySpace ||--o{ FamilyEvent : space
  User ||--o{ FamilyEvent : organizer
  FamilyEvent ||--o{ EventGuest : event
  FamilyEvent ||--o{ EventTask : event
  FamilyEvent ||--o{ EventExpense : event
  FamilyEvent ||--o{ EventContribution : event
  FamilyEvent ||--o{ EventPoll : event
  FamilyEvent ||--o{ EventComment : event
  User ||--o{ EventComment : author
  FamilySpace ||--o{ SocialPost : space
  User ||--o{ SocialPost : author
  SocialPost ||--o{ SocialComment : post
  User ||--o{ SocialComment : author
  SocialPost ||--o{ SocialReaction : post
  User ||--o{ SocialReaction : user
  User ||--o{ FriendConnection : requester
  User ||--o{ FriendConnection : addressee
  FamilySpace ||--o{ CelebrationWish : space
  User ||--o{ CelebrationWish : fromUser
```

### Emergency, Bridge, and Family Care

```mermaid
erDiagram
  User {
    varchar id PK "varchar(36); required"
    varchar email UK "varchar(254); required"
    varchar displayName "varchar(120); required"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
    datetime emailVerifiedAt "datetime; optional"
    boolean emailVerified "boolean; required"
    varchar image "varchar(2048); optional"
    date dateOfBirth "date; optional"
  }
  FamilySpace {
    varchar id PK "varchar(36); required"
    varchar name "varchar(80); required"
    varchar lang "varchar(2); required"
    varchar ownerId FK "varchar(36); required"
    int graphRevision "int; required"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  Membership {
    varchar id PK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar userId FK "varchar(36); required"
    membershiprole role "membershiprole; required"
    membershipstatus status "membershipstatus; required"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  Person {
    varchar id PK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar linkedUserId FK "varchar(36); optional"
    varchar createdById FK "varchar(36); optional"
    varchar uid "varchar(64); optional"
    varchar name "varchar(120); required"
    varchar gender "varchar(16); optional"
    varchar lang "varchar(2); required"
    personstatus status "personstatus; required"
    personvisibility visibility "personvisibility; required"
    int birthYear "int; optional"
    int deathYear "int; optional"
    varchar biography "varchar(500); optional"
    varchar mergedIntoId FK "varchar(36); optional"
    int revision "int; required"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  Notification {
    varchar id PK "varchar(36); required"
    varchar recipientId FK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar kind "varchar(40); required"
    varchar subjectId "varchar(36); optional"
    boolean actionRequired "boolean; required"
    datetime readAt "datetime; optional"
    datetime resolvedAt "datetime; optional"
    datetime expiresAt "datetime; optional"
    datetime createdAt "datetime; required"
  }
  EmergencyAlert {
    varchar id PK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar authorId FK "varchar(36); required"
    varchar affectedMemberName "varchar(120); optional"
    varchar title "varchar(180); required"
    varchar category "varchar(32); required"
    varchar priority "varchar(16); required"
    varchar lifecycle "varchar(16); required"
    varchar visibility "varchar(24); required"
    int urgencyScore "int; required"
    text description "text; required"
    text resolutionSummary "text; optional"
    varchar location "varchar(200); optional"
    varchar bloodGroup "varchar(12); optional"
    varchar contactPhone "varchar(40); optional"
    json coordinatorsJson "json; optional"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  EmergencySlot {
    varchar id PK "varchar(36); required"
    varchar alertId FK "varchar(36); required"
    varchar title "varchar(160); required"
    datetime startAt "datetime; required"
    datetime endAt "datetime; required"
    varchar location "varchar(200); optional"
    text instructions "text; optional"
    int capacity "int; required"
    varchar status "varchar(16); required"
    json volunteersJson "json; optional"
    datetime createdAt "datetime; required"
  }
  EmergencyUpdate {
    varchar id PK "varchar(36); required"
    varchar alertId FK "varchar(36); required"
    varchar authorId FK "varchar(36); required"
    text text "text; required"
    datetime createdAt "datetime; required"
  }
  EmergencyComment {
    varchar id PK "varchar(36); required"
    varchar alertId FK "varchar(36); required"
    varchar authorId FK "varchar(36); required"
    text text "text; required"
    datetime createdAt "datetime; required"
  }
  EmergencyAssignmentRequest {
    varchar id PK "varchar(36); required"
    varchar alertId FK "varchar(36); required"
    varchar itemId "varchar(36); required"
    varchar kind "varchar(16); required"
    varchar targetName "varchar(120); required"
    varchar status "varchar(16); required"
    datetime createdAt "datetime; required"
  }
  EmergencyTask {
    varchar id PK "varchar(36); required"
    varchar alertId FK "varchar(36); required"
    varchar title "varchar(160); required"
    varchar status "varchar(16); required"
    varchar volunteerId "varchar(36); optional"
    varchar volunteerName "varchar(120); optional"
    datetime createdAt "datetime; required"
  }
  EmergencyBridgeCard {
    varchar id PK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar ownerUserId FK "varchar(36); required"
    varchar personName "varchar(120); required"
    varchar relationLabel "varchar(60); required"
    int age "int; optional"
    varchar token UK "varchar(64); required"
    boolean active "boolean; required"
    boolean aiPhotoIdEnabled "boolean; required"
    varchar aiPhotoIdConsentDate "varchar(20); optional"
    varchar bloodGroup "varchar(12); optional"
    varchar allergies "varchar(300); optional"
    varchar conditions "varchar(300); optional"
    varchar medications "varchar(300); optional"
    text medicalNotes "text; optional"
    varchar emergencyContactName "varchar(120); required"
    varchar emergencyContactPhone "varchar(40); required"
    json contactsJson "json; optional"
    json visibilityJson "json; optional"
    json automationJson "json; optional"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  EmergencyBridgeLog {
    varchar id PK "varchar(36); required"
    varchar cardId FK "varchar(36); required"
    varchar eventType "varchar(40); required"
    varchar source "varchar(24); required"
    varchar situation "varchar(160); optional"
    varchar locationLabel "varchar(200); optional"
    float latitude "float; optional"
    float longitude "float; optional"
    float accuracyMeters "float; optional"
    varchar mapsUrl "varchar(240); optional"
    boolean notified "boolean; required"
    json channelsJson "json; optional"
    varchar responderNote "varchar(300); optional"
    datetime createdAt "datetime; required"
  }
  CareAccessGrant {
    varchar id PK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar caregiverId FK "varchar(36); required"
    varchar recipientPersonId "varchar(36); optional"
    varchar recipientName "varchar(120); required"
    json categoriesJson "json; required"
    varchar status "varchar(20); required"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  CarePrescription {
    varchar id PK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar recipientPersonId "varchar(36); optional"
    varchar recipientName "varchar(120); required"
    varchar medicine "varchar(200); required"
    json medicinesJson "json; optional"
    varchar doctor "varchar(120); optional"
    varchar prescribedDate "varchar(20); required"
    text notes "text; optional"
    varchar fileName "varchar(200); optional"
    varchar fileUrl "varchar(300); optional"
    json sharedWithJson "json; optional"
    boolean reviewRequired "boolean; required"
    datetime createdAt "datetime; required"
  }
  CareTask {
    varchar id PK "varchar(36); required"
    varchar spaceId FK "varchar(36); required"
    varchar recipientPersonId "varchar(36); optional"
    varchar recipientName "varchar(120); required"
    varchar title "varchar(160); required"
    varchar category "varchar(32); required"
    text instructions "text; optional"
    varchar startDate "varchar(20); required"
    varchar endDate "varchar(20); required"
    json timesJson "json; required"
    varchar recurrence "varchar(20); required"
    json weekdaysJson "json; optional"
    varchar assignedToUserId FK "varchar(36); optional"
    varchar reminder "varchar(20); required"
    varchar prescriptionId FK "varchar(36); optional"
    boolean reviewRequired "boolean; required"
    boolean cancelled "boolean; required"
    datetime createdAt "datetime; required"
    datetime updatedAt "datetime; required"
  }
  CareOccurrence {
    varchar id PK "varchar(36); required"
    varchar taskId FK "varchar(36); required"
    varchar date "varchar(20); required"
    varchar time "varchar(10); required"
    varchar status "varchar(24); required"
    varchar actorUserId FK "varchar(36); optional"
    datetime confirmedAt "datetime; required"
  }
  User ||--o{ FamilySpace : owner
  FamilySpace ||--o{ Membership : space
  User ||--o{ Membership : user
  FamilySpace ||--o{ Person : space
  User o|--o{ Person : linkedUser
  User o|--o{ Person : createdBy
  Person o|--o| Person : mergedInto (spaceId+mergedIntoId)
  User ||--o{ Notification : recipient
  FamilySpace ||--o{ Notification : space
  FamilySpace ||--o{ EmergencyAlert : space
  User ||--o{ EmergencyAlert : author
  EmergencyAlert ||--o{ EmergencySlot : alert
  EmergencyAlert ||--o{ EmergencyUpdate : alert
  User ||--o{ EmergencyUpdate : author
  EmergencyAlert ||--o{ EmergencyComment : alert
  User ||--o{ EmergencyComment : author
  EmergencyAlert ||--o{ EmergencyAssignmentRequest : alert
  EmergencyAlert ||--o{ EmergencyTask : alert
  FamilySpace ||--o{ EmergencyBridgeCard : space
  User ||--o{ EmergencyBridgeCard : owner
  EmergencyBridgeCard ||--o{ EmergencyBridgeLog : card
  FamilySpace ||--o{ CareAccessGrant : space
  User ||--o{ CareAccessGrant : caregiver
  FamilySpace ||--o{ CarePrescription : space
  FamilySpace ||--o{ CareTask : space
  User o|--o{ CareTask : assignedTo
  CarePrescription o|--o{ CareTask : prescription
  CareTask ||--o{ CareOccurrence : task
  User o|--o{ CareOccurrence : actor
```

## Case-sensitive table compatibility

Existing migrations created `FamilyEvent` with the canonical PascalCase name, while
two later migrations use lowercase `familyevent` in SQL. This is compatible with
MariaDB/MySQL configurations that treat table names case-insensitively, but may
fail on case-sensitive Linux hosts. Do not rewrite or delete the checksums of
already-applied migrations. Before deploying to a case-sensitive database:

1. Confirm the exact physical table name with `SHOW TABLES`.
2. Add a new compatibility migration that targets the exact existing table name.
3. Preserve the original migration history and checksums.
4. Run migrations only in a backup/restore-tested environment.

## Additive uniqueness pending migration

The schema now defines `@@unique([eventId, userId])` for `EventGuest` to prevent
duplicate RSVP rows. Existing databases must deduplicate conflicting rows before
this constraint is deployed. The migration should be additive and should not
rewrite existing `FamilyEvent` table names.
