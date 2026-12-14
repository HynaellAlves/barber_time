-- DropForeignKey
ALTER TABLE "BarbeariaUsuario" DROP CONSTRAINT "BarbeariaUsuario_barbeariaId_fkey";

-- AddForeignKey
ALTER TABLE "BarbeariaUsuario" ADD CONSTRAINT "BarbeariaUsuario_barbeariaId_fkey" FOREIGN KEY ("barbeariaId") REFERENCES "Barbearia"("id") ON DELETE CASCADE ON UPDATE CASCADE;
