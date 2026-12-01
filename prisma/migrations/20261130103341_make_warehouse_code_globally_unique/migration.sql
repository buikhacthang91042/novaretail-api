/*
  Warnings:

  - A unique constraint covering the columns `[code]` on the table `Warehouse` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "Warehouse_branchId_code_key";

-- CreateIndex
CREATE UNIQUE INDEX "Warehouse_code_key" ON "Warehouse"("code");
