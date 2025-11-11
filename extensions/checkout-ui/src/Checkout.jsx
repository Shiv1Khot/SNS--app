import React, { useEffect, useState } from "react";
import {
  reactExtension,
  useCartLines,
  useApplyCartLinesChange,
  Banner,
  useNote
} from "@shopify/ui-extensions-react/checkout";

// Set up the entry point for the extension
export default reactExtension("purchase.checkout.block.render", () => <App />);

function App() {
  const applyCartLinesChange = useApplyCartLinesChange();
  const [showError, setShowError] = useState(false);
  const [adding, setAdding] = useState(false);
  const lines = useCartLines();
  const [removedtierProducts, updateTierRemovedFlag] = useState(false);
  const [tierProducts, setTierProducts] = useState([])
  const applyNoteChange = useNote();

  useEffect(() => {
    if(applyNoteChange) {
    const freeProducts = applyNoteChange.split(', ').filter(item => item);
    if(freeProducts.length > 0) {
      setTierProducts(freeProducts)
    }
    else {
      setAdding(false);
    }
  }
  },[applyNoteChange])

  useEffect(() => {
    (async () => {
      if(removedtierProducts && tierProducts?.length > 0) {
        setAdding(true);
        for(let product of tierProducts) {
          if(product) {
            await handleAddToCart(`gid://shopify/ProductVariant/${product}`)
          }
        }
        setAdding(false);
    }
    })();
  }, [tierProducts,removedtierProducts])


  useEffect(() => {
    if (lines.length > 0) {
      setAdding(true);
      let doesTierProductExist = false; //for complimentary product
      lines.forEach(async (line) => {
        let isTieredProduct = false;
        doesTierProductExist = false;
        line?.attributes?.forEach(attr => {
          if (attr.key == "_tier" && attr.value == "true") {
            isTieredProduct = true;
            doesTierProductExist = true;
          }
        });
        if (!removedtierProducts) {
          if (isTieredProduct) {
            await removeCartItem(line);
          }
        }
      })
      if (!doesTierProductExist) {
        updateTierRemovedFlag(true);
        setAdding(false);
      }
    }
  }, [lines])

  useEffect(() => {
    if (showError) {
      const timer = setTimeout(() => setShowError(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [showError]);

  async function removeCartItem(line) {
    const removeItem = await applyCartLinesChange({
      type: 'removeCartLine',
      id: `${line.id}`,
      quantity: line.quantity
    })
    return removeItem;
  }
  async function handleAddToCart(constiantId) {
    const result = await applyCartLinesChange({
      type: 'addCartLine',
      merchandiseId: constiantId,
      quantity: 1,
      attributes: [
        {
          "key": "_tier",
          "value": "true"
        }
      ]
    });
    if (result.type == "error") {
      setTimeout(async () => {
        await handleAddToCart(constiantId);
      }, 2000)
    }
    else {
      return result;
    }
  }
  //need to find a way to globalise the error
  // if (adding) {
  //   return (
  //     <Banner
  //       status="critical"
  //       title="Updating the offers."
  //     />
  //   )
  // }
}