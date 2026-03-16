-- CreateTable
CREATE TABLE "StudioList" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "icon" TEXT NOT NULL DEFAULT 'Heart',
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudioList_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudioListItem" (
    "id" TEXT NOT NULL,
    "listId" TEXT NOT NULL,
    "studioId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudioListItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StudioList_userId_idx" ON "StudioList"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "StudioList_userId_name_key" ON "StudioList"("userId", "name");

-- CreateIndex
CREATE INDEX "StudioListItem_studioId_idx" ON "StudioListItem"("studioId");

-- CreateIndex
CREATE UNIQUE INDEX "StudioListItem_listId_studioId_key" ON "StudioListItem"("listId", "studioId");

-- AddForeignKey
ALTER TABLE "StudioList" ADD CONSTRAINT "StudioList_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudioListItem" ADD CONSTRAINT "StudioListItem_listId_fkey" FOREIGN KEY ("listId") REFERENCES "StudioList"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudioListItem" ADD CONSTRAINT "StudioListItem_studioId_fkey" FOREIGN KEY ("studioId") REFERENCES "Studio"("id") ON DELETE CASCADE ON UPDATE CASCADE;
