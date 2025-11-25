#!/bin/bash

# Corriger le pattern problématique dans tous les fichiers .ts
find . -name "*.ts" -type f -exec sed -i 's/{ params }: { params: Promise<any> }: { params: Promise<{ id: string }> }/{ params }: { params: Promise<{ id: string }> }/g' {} +

# Corriger un autre pattern commun
find . -name "*.ts" -type f -exec sed -i 's/{ params }: { params: Promise<any> }: RouteParams/{ params }: RouteParams/g' {} +

# Corriger le pattern avec Record
find . -name "*.ts" -type f -exec sed -i 's/{ params }: { params: Promise<any> }: { params: Record<string, string> }/{ params }: { params: Promise<{ userId: string }> }/g' {} +

# Corriger le pattern avec userId
find . -name "*.ts" -type f -exec sed -i 's/{ params }: { params: Promise<any> }: { params: { userId: string } }/{ params }: { params: Promise<{ userId: string }> }/g' {} +

echo "✅ Toutes les corrections ont été appliquées !"
