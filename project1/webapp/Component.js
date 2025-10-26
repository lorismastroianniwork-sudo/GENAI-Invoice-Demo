sap.ui.define([
    "sap/ui/core/UIComponent",
    "project1/model/models"
], (UIComponent, models) => {
    "use strict";

    return UIComponent.extend("project1.Component", {
        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        init() {
            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);

            // set the device model
            this.setModel(models.createDeviceModel(), "device");

             //logo
            const oRootPath = jQuery.sap.getModulePath("project1"); // your resource root

            const oImageModel = new sap.ui.model.json.JSONModel({
                path: oRootPath
            });
            this.setModel(oImageModel, "rootModel");


            // enable routing
            this.getRouter().initialize();
        }
    });
});