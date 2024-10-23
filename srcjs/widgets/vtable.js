import "widgets";
import * as VTable from "@visactor/vtable";

HTMLWidgets.widget({

  name: "vtable",

  type: "output",

  factory: function(el, width, height) {

    let vtable;

    return {

      renderValue: function(x) {

        vtable = new VTable.ListTable(el, x.specs);

      },

      resize: function(width, height) {

        // TODO: code to re-render the widget with a new size

      }

    };
  }
});
