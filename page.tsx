"use client";

import Link from "next/link";
import Image from "next/image";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Heart,
  ShoppingCart,
  Trash2,
  Star,
  GitCompare,
} from "lucide-react";
import { products } from "@/lib/data/products";
import { useStore } from "@/lib/store-context";
import { cn } from "@/lib/utils";

export default function FavoritosPage() {
  const { state, dispatch } = useStore();

  const wishlistProducts = products.filter((p) =>
    state.wishlist.includes(p.id)
  );

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav className="text-sm text-muted-foreground mb-8">
          <Link href="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <span className="mx-2">/</span>
          <span className="text-foreground">Favoritos</span>
        </nav>

        <div className="mb-8">
          <h1 className="font-serif text-3xl md:text-4xl font-bold text-foreground mb-2">
            Meus Favoritos
          </h1>
          <p className="text-muted-foreground">
            {wishlistProducts.length} produto(s) na sua lista de desejos
          </p>
        </div>

        {wishlistProducts.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {wishlistProducts.map((product) => {
              const discount = product.originalPrice
                ? Math.round(
                    ((product.originalPrice - product.price) /
                      product.originalPrice) *
                      100
                  )
                : 0;

              const isInCompare = state.compareList.includes(product.id);

              return (
                <div
                  key={product.id}
                  className="group bg-card rounded-xl border border-border overflow-hidden hover:border-primary/50 hover:shadow-lg transition-all"
                >
                  <Link
                    href={`/produto/${product.slug}`}
                    className="relative aspect-square block overflow-hidden"
                  >
                    <Image
                      src={product.images[0] || "/placeholder.svg"}
                      alt={product.name}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    {product.isNew && (
                      <Badge className="absolute top-3 left-3 bg-green-500 text-white">
                        Novo
                      </Badge>
                    )}
                    {discount > 0 && (
                      <Badge className="absolute top-3 right-3 bg-red-500 text-white">
                        -{discount}%
                      </Badge>
                    )}
                  </Link>
                  <div className="p-4">
                    <Badge variant="outline" className="mb-2 text-xs">
                      {product.subcategory === "gaming"
                        ? "Gaming"
                        : "Corporativo"}
                    </Badge>
                    <Link href={`/produto/${product.slug}`}>
                      <h3 className="font-semibold text-foreground hover:text-primary transition-colors line-clamp-1 mb-1">
                        {product.name}
                      </h3>
                    </Link>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                        <span className="text-sm font-medium text-foreground">
                          {product.rating}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        ({product.reviewCount})
                      </span>
                    </div>
                    <div className="mb-4">
                      {product.originalPrice && (
                        <p className="text-sm text-muted-foreground line-through">
                          R$ {product.originalPrice.toFixed(2).replace(".", ",")}
                        </p>
                      )}
                      <p className="text-xl font-bold text-primary">
                        R$ {product.price.toFixed(2).replace(".", ",")}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        className="flex-1"
                        onClick={() =>
                          dispatch({ type: "ADD_TO_CART", product })
                        }
                      >
                        <ShoppingCart className="w-4 h-4 mr-2" />
                        Comprar
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() =>
                          dispatch({
                            type: "TOGGLE_COMPARE",
                            productId: product.id,
                          })
                        }
                        className={cn(isInCompare && "text-primary border-primary")}
                      >
                        <GitCompare className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() =>
                          dispatch({
                            type: "TOGGLE_WISHLIST",
                            productId: product.id,
                          })
                        }
                        className="text-red-500 hover:text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="max-w-md mx-auto text-center py-16">
            <div className="w-24 h-24 mx-auto mb-6 bg-muted rounded-full flex items-center justify-center">
              <Heart className="w-12 h-12 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-semibold text-foreground mb-4">
              Sua lista está vazia
            </h2>
            <p className="text-muted-foreground mb-8">
              Adicione produtos aos favoritos clicando no ícone de coração para
              salvá-los aqui.
            </p>
            <Button asChild size="lg">
              <Link href="/catalogo">Explorar Produtos</Link>
            </Button>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
