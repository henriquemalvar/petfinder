CREATE INDEX "User_latitude_longitude_idx" ON "User"("latitude", "longitude");

CREATE INDEX "Pet_userId_createdAt_idx" ON "Pet"("userId", "createdAt");

CREATE INDEX "Post_createdAt_idx" ON "Post"("createdAt");

CREATE INDEX "Post_type_status_createdAt_idx" ON "Post"("type", "status", "createdAt");

CREATE INDEX "Post_userId_createdAt_idx" ON "Post"("userId", "createdAt");

CREATE INDEX "Post_petId_idx" ON "Post"("petId");

CREATE INDEX "Comment_postId_createdAt_idx" ON "Comment"("postId", "createdAt");

CREATE INDEX "Comment_userId_idx" ON "Comment"("userId");

CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");

CREATE INDEX "Notification_userId_read_idx" ON "Notification"("userId", "read");

CREATE INDEX "Notification_postId_idx" ON "Notification"("postId");
