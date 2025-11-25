#!/bin/bash

# Liste tous les fichiers avec x-auth-token (sauf login/route.ts)
find src/ -name "*.tsx" -o -name "*.ts" | grep -v "src/app/api/auth/login/route.ts" | while read file; do
  if grep -q "x-auth-token" "$file"; then
    echo "🔧 Correction de: $file"
    
    # Créer un fichier temporaire avec les corrections
    sed '
      s/"x-auth-token": token || "",/"Authorization": "Bearer " + token,/g
      s/"x-auth-token": _token || "",/"Authorization": "Bearer " + _token,/g
    ' "$file" > "$file.tmp"
    
    # Remplacer le fichier original
    mv "$file.tmp" "$file"
  fi
done

# Correction spéciale pour notifications-service.ts
if [ -f "src/lib/notifications-service.ts" ]; then
  echo "🔧 Correction spéciale: src/lib/notifications-service.ts"
  sed 's/"x-auth-token": token || ""/"Authorization": "Bearer " + token/g' "src/lib/notifications-service.ts" > "src/lib/notifications-service.ts.tmp"
  mv "src/lib/notifications-service.ts.tmp" "src/lib/notifications-service.ts"
fi

echo "✅ CORRECTION TERMINÉE !"
