-- Chỉ thêm cột và bảng mới, không đụng tới dữ liệu đang có.
ALTER TABLE "User" ADD COLUMN "frame" VARCHAR(20) NOT NULL DEFAULT 'rank';
ALTER TABLE "Question" ADD COLUMN "memorizeMs" INTEGER;

CREATE TABLE "Friendship" (
    "userAId" UUID NOT NULL,
    "userBId" UUID NOT NULL,
    "requestedById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "acceptedAt" TIMESTAMP(3),
    CONSTRAINT "Friendship_pkey" PRIMARY KEY ("userAId","userBId")
);
CREATE INDEX "Friendship_userBId_idx" ON "Friendship"("userBId");
ALTER TABLE "Friendship" ADD CONSTRAINT "Friendship_userAId_fkey" FOREIGN KEY ("userAId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Friendship" ADD CONSTRAINT "Friendship_userBId_fkey" FOREIGN KEY ("userBId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
