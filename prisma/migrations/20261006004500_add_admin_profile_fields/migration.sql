-- Adopt the manually added products.description column into the migration history
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "description" TEXT;

-- AlterTable
ALTER TABLE "admin_users" ADD COLUMN     "password_changed_at" TIMESTAMPTZ(6),
ADD COLUMN     "profile_image" VARCHAR(500);
