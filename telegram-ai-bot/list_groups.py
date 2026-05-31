"""Katıldığın grupları listele - MONITORED_GROUPS'a eklemek için ID'leri bul."""

import asyncio
from group_listener import get_joined_groups


async def main():
    groups = await get_joined_groups()
    print("\n📋 Katıldığın Gruplar:\n")
    print(f"{'ID':<15} {'İsim'}")
    print("-" * 50)
    for g in groups:
        print(f"{g['id']:<15} {g['title']}")
    print(f"\n Toplam: {len(groups)} grup/kanal")
    print("\n💡 İzlemek istediğin grup ID'lerini group_listener.py'daki")
    print("   MONITORED_GROUPS listesine ekle.")


if __name__ == "__main__":
    asyncio.run(main())
