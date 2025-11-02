sap.ui.define([
    "project1/controller/BaseController",
    "../model/formatter",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/Sorter",
    "sap/ui/core/Fragment",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "sap/ui/core/BusyIndicator"

], (BaseController, formatter, JSONModel, Filter, FilterOperator, Sorter, Fragment, MessageBox, MessageToast, BusyIndicator) => {
    "use strict";

    var that;
    return BaseController.extend("project1.controller.View1", {
        formatter: formatter,



        onInit() {
            BusyIndicator.show(0);
            that = this;
            this._oRouter = sap.ui.core.UIComponent.getRouterFor(this);
            this._oRouter.getRoute("view1").attachMatched(this._onRouteMatched, this);

        },


        _onRouteMatched: async function () {
            try {
                this.i18n = this.getView().getModel("i18n").getResourceBundle();

                var oData = await this.getDocumentJobs();

                this.getView().setModel(new JSONModel({
                    Invoices: oData.results
                }), "invoice");
            } catch (e) {

            } finally {
                BusyIndicator.hide();
            }

            // Ottieni le tabelle Grid Table (sap.ui.table.Table)
            var tableToRegister = this.byId("tableToRegister");

            // Per Grid Table usiamo getBinding("rows") invece di getBinding("items")
            var oBindingToRegister = tableToRegister.getBinding("rows");

            // Crea i filtri per la tabella "Da registrare"
            var aFiltersToRegister = [
                new Filter("status", FilterOperator.NE, "CONFIRMED")
            ];
            oBindingToRegister.filter(aFiltersToRegister);
            this.getView().getModel("invoice").setProperty("/countToBeReg", oBindingToRegister.getLength());

            // Filtro per la tabella "Registrata"
            var tableRegistered = this.byId("tableRegistered");
            var oBindingRegistered = tableRegistered.getBinding("rows");

            var aFiltersRegistered = [
                new Filter("status", FilterOperator.EQ, "CONFIRMED")
            ];
            oBindingRegistered.filter(aFiltersRegistered);
            this.getView().getModel("invoice").setProperty("/countReg", oBindingRegistered.getLength());
            this.getView().getModel("invoice").refresh(true);

            // Imposta la tab selezionata
            this.getView().byId("idIconTabBar").setSelectedKey("DONE");
        },




        formatFilter: function (table) {
            var aItems = table.getItems();

            // Crea un array per contenere i valori dei filtri
            var aFiltersToRegister = [];

            // Estrai i dati da ciascuna riga (ColumnListItem) della tabella
            aItems.forEach(function (oItem) {
                // Accedi alle celle della riga
                var cells = oItem.getCells();

                // Estrai i dati necessari dalle celle
                var docName = cells[0].getText();  // Ad esempio, il valore nella prima cella
                var tipoFattura = cells[2].getText();  // Valore nella terza cella
                var fornitore = cells[3].getText();  // Valore nella quarta cella
                var importo = cells[4].getText();  // Valore nella quinta cella

                // Crea un filtro per ciascun dato estratto (ad esempio, puoi fare una comparazione)
                if (docName) {
                    aFiltersToRegister.push(new Filter("DocName", FilterOperator.EQ, docName));
                }
                if (tipoFattura) {
                    aFiltersToRegister.push(new Filter("TipoFattura", FilterOperator.EQ, tipoFattura));
                }
                if (fornitore) {
                    aFiltersToRegister.push(new Filter("Fornitore", FilterOperator.EQ, fornitore));
                }
                if (importo) {
                    aFiltersToRegister.push(new Filter("Importo", FilterOperator.EQ, importo));
                }
            });

            var oBindingToRegister = table.getBinding("items");
            oBindingToRegister.filter(aFiltersToRegister);
            this.getView().getModel("invoiceFilter").setProperty("/filters", aFiltersToRegister);


        },


        onFilterSelect: function (oEvent, sKey) {
            if (sKey == null || sKey == undefined) {
                var sKey = oEvent.getParameter("key"); // Ottieni la chiave della scheda selezionata

            }
            var aFilters = [];

            // Applica il filtro in base alla scheda selezionata
            if (sKey === "DONE") {
                var oTable = this.byId("tableToRegister");
                var oBinding = oTable.getBinding("rows");

                aFilters.push(new Filter("status", FilterOperator.NE, "CONFIRMED"));
            } else if (sKey === "CONFIRMED") {
                var oTable = this.byId("tableRegistered");
                var oBinding = oTable.getBinding("rows");
                aFilters.push(new Filter("status", FilterOperator.EQ, "CONFIRMED"));

            }
            // Applica il filtro alla binding della tabella
            oBinding.filter(aFilters);

        },

        /* onFilterSelect: function (oEvent) {
             var sSelectedKey = oEvent.getParameter("key");
             var oViewSettingsDialog = this.byId("viewSettingsDialog");
         
             if (sSelectedKey === "01") {
                 // Imposta il modello per la tab 'Da registrare'
                 //oViewSettingsDialog.setModel(this.getView().getModel("invoice"), "invoice");
                 oViewSettingsDialog.getFilterItems().forEach(function (oFilterItem) {
                     oFilterItem.bindProperty("items", "invoice>/InvoicesToRegister");
                 });
             } else if (sSelectedKey === "02") {
                 // Imposta il modello per la tab 'Registrata'
                 var tableRegistered = this.byId("tableRegistered");
                 var oBindingRegistered = tableRegistered.getBinding("items");
 
                 // Ora prendi il modello e legalo direttamente agli item della tabella
                 var oModel = this.getView().getModel("invoice");
 
                 oViewSettingsDialog.getFilterItems().forEach(function (oFilterItem) {
                     // Associa i filtri agli stessi dati mostrati nella tabella
                     oFilterItem.bindProperty("items", {
                         path: oBindingRegistered.getPath(), // Utilizza il path degli items dalla tabella
                         model: "invoice"
                     });
                 });    
 
             }
         },*/

        onRowSelect: function (oEvent) {
            try {
                BusyIndicator.show(0);
                var parms = {};
                // Per Grid Table con RowAction, ottieni il binding context dalla row
                var oRow = oEvent.getParameter("row");
                var oContext = oRow.getBindingContext("invoice");
                var invoiceId = oContext.getProperty("id");
                parms.ID = invoiceId;
                this.goToRoute("view2", { query: parms });
            } catch (e) {
                console.error("Error in onRowSelect:", e);
            } finally {
                //BusyIndicator.hide()
            }

        },

        onPressAdd: async function (oEvent) {
            var oView = this.getView();
            //Creo il dialog se non esiste
            if (!this._insertDialog) {
                this._insertDialog = await Fragment.load({
                    id: oView.getId(),
                    name: "project1.view.fragment.DialogAdd",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    return oDialog;
                });
            }
            this._insertDialog.open();
        },

        onPressClose: function () {
            this._insertDialog.close()
        },

        onSort: async function (oEvent) {
            var oView = this.getView();
            if (!this._sortDialog) {
                this._sortDialog = await Fragment.load({
                    id: oView.getId(),
                    name: "project1.view.fragment.SortDialog",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    return oDialog;
                });
            }
            this._sortDialog.open();
        },

        onSortRegistered: async function (oEvent) {
            var oView = this.getView();
            if (!this._sortDialog) {
                this._sortDialog = await Fragment.load({
                    id: oView.getId(),
                    name: "project1.view.fragment.SortDialogRegistered",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    return oDialog;
                });
            }
            this._sortDialog.open();
        },

        onApplySort: function (oEvent) {
            this._sortDialog = null;
            var selectedTab = this.getView().byId("idIconTabBar").getSelectedKey();
            if (selectedTab === "DONE") {
                var oTable = this.byId("tableToRegister");
            } else {
                var oTable = this.byId("tableRegistered");
            }

            var mParams = oEvent.getParameters(),
                oBinding = oTable.getBinding("rows"),
                sPath,
                bDescending,
                aSorters = [];

            sPath = mParams.sortItem.getKey();
            bDescending = mParams.sortDescending;
            aSorters.push(new Sorter(sPath, bDescending));

            // apply the selected sort and group settings
            oBinding.sort(aSorters);
            //this._sortDialog.close();
        },

        onFilter: async function (oEvent) {
            this._filterDialog = null;
            var oView = this.getView();
            var oIconTabBar = oView.byId("idIconTabBar");
            var sSelectedKey = oIconTabBar.getSelectedKey(); // Ottieni la tab attiva

            var oModel = this.getView().getModel("invoice");
            var aInvoices = oModel.getProperty("/Invoices"); // Recupera tutte le fatture

            // Filtra i dati in base alla tab attiva
            var aFilteredInvoices = aInvoices.filter(function (oInvoice) {
                return oInvoice.status === sSelectedKey; // Mostra solo le fatture corrispondenti alla tab attiva
            });

            // Aggiorna il modello dei filtri con i dati filtrati
            var oFilterModel = this.getView().getModel("invoiceFilter");
            oFilterModel.setProperty("/filters", aFilteredInvoices);

            // Carica la dialog solo se non esiste già
            if (!this._filterDialog) {
                this._filterDialog = await Fragment.load({
                    id: oView.getId(),
                    name: "project1.view.fragment.FilterDialog",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    return oDialog;
                });
            }

            this._filterDialog.open();
        },

        onFilterRegistered: async function (oEvent) {
            this._filterDialog = null;
            var oView = this.getView();
            var oIconTabBar = oView.byId("idIconTabBar");
            var sSelectedKey = oIconTabBar.getSelectedKey(); // Ottieni la tab attiva

            var oModel = this.getView().getModel("invoice");
            var aInvoices = oModel.getProperty("/Invoices"); // Recupera tutte le fatture

            // Filtra i dati in base alla tab attiva
            var aFilteredInvoices = aInvoices.filter(function (oInvoice) {
                return oInvoice.status === sSelectedKey; // Mostra solo le fatture corrispondenti alla tab attiva
            });

            // Aggiorna il modello dei filtri con i dati filtrati
            var oFilterModel = this.getView().getModel("invoiceFilter");
            oFilterModel.setProperty("/filters", aFilteredInvoices);

            // Carica la dialog solo se non esiste già
            if (!this._filterDialog) {
                this._filterDialog = await Fragment.load({
                    id: oView.getId(),
                    name: "project1.view.fragment.FilterDialogRegistered",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    return oDialog;
                });
            }

            this._filterDialog.open();
        },
        /* onFilter: async function (oEvent) {
             var oView = this.getView();
             if (!this._filterDialog) {
                 this._filterDialog = await Fragment.load({
                     id: oView.getId(),
                     name: "project1.view.fragment.FilterDialog",
                     controller: this
                 }).then(function (oDialog) {
                     oView.addDependent(oDialog);
                     return oDialog;
                 });
             }
             this._filterDialog.open();
         },*/


        onApplyFilter: function (oEvent) {

            var selectedTab = this.getView().byId("idIconTabBar").getSelectedKey();
            if (selectedTab === "DONE") {
                var oTable = this.byId("tableToRegister");
            } else {
                var oTable = this.byId("tableRegistered");
            }
            var mParams = oEvent.getParameters(),
                filterName = Object.keys(mParams.filterCompoundKeys)[0],
                oBinding = oTable.getBinding("rows"),
                aFilters = [];

            mParams.filterItems.forEach(function (oItem) {
                var aSplit = oItem.getKey();
                var oFilter = new Filter(filterName, FilterOperator.EQ, aSplit);
                var oFilterTable = new Filter("status", FilterOperator.EQ, selectedTab);
                aFilters.push(oFilter, oFilterTable);
            });

            // apply filter settings
            oBinding.filter(aFilters);

        },

        onReset: function () {
            var oView = this.getView();
            var selectedTab = this.getView().byId("idIconTabBar").getSelectedKey();
            if (selectedTab === "DONE") {
                var oTable = this.byId("tableToRegister");
            } else {
                var oTable = this.byId("tableRegistered");
            }
            var oBinding = oTable.getBinding("rows");
            var oIconTab = oView.byId("idIconTabBar");
            oBinding.filter([]);
            oBinding.sort([]);
            this.onFilterSelect(null, oIconTab.getSelectedKey());


            if (this._filterDialog) {
                this._filterDialog.destroy();
                this._filterDialog = null;
            } else if (this._sortDialog) {
                this._sortDialog.destroy();
                this._sortDialog = null;
            } // altrimenti ho già la dialog aperta alla vecchia lista dei filtri

            // Refresh del modello
            oView.getModel("invoice").refresh(true);

        },

        onDelete: function () {
            var selectedTab = this.getView().byId("idIconTabBar").getSelectedKey();
            if (selectedTab === "DONE") {
                var oTable = this.byId("tableToRegister");
            } else {
                var oTable = this.byId("tableRegistered");
            }
            const oModel = this.getView().getModel("invoice");
            let aInvoices = oModel.getProperty("/Invoices");

            // Per Grid Table ottieni gli indici selezionati invece degli items
            const aSelectedIndices = oTable.getSelectedIndices();

            if (aSelectedIndices.length === 0) {
                MessageBox.warning(this.i18n.getText("noSelectionMsg"));
                return;
            }

            MessageBox.confirm(this.i18n.getText("deleteMultiple"), {
                title: this.i18n.getText("Eliminazione"),
                actions: [MessageBox.Action.YES, MessageBox.Action.NO],
                onClose: async function (oAction) {
                    if (oAction === MessageBox.Action.YES) {
                        // Ottieni i context dei rows selezionati
                        var aJobsId = [];
                        aSelectedIndices.forEach(function(iIndex) {
                            var oContext = oTable.getContextByIndex(iIndex);
                            if (oContext) {
                                var oInvoice = oContext.getObject();
                                aJobsId.push(oInvoice.id);
                            }
                        });

                        // Aggiorna il modello e svuota la selezione
                        await this.deleteDocumentJobs(aJobsId);
                        oTable.clearSelection();
                        MessageBox.success(this.i18n.getText("deleteSuccess"));
                        this._onRouteMatched();
                    }
                }.bind(this)
            });
        },

        onSelectionChange: function (oEvent) {
            const oTable = oEvent.getSource();
            // Per Grid Table usa getSelectedIndices() invece di getSelectedContexts()
            const aSelectedIndices = oTable.getSelectedIndices();
            const deleteBtn = this.byId("deleteBtn");

            // Abilita il bottone delete se ci sono righe selezionate
            if (aSelectedIndices.length > 0) {
                deleteBtn.setEnabled(true);
            } else {
                deleteBtn.setEnabled(false);
            }
        },

        onFileChange: function () {
            var oFileUploader = this.byId("fileUploader");
            var oUploadButton = this.byId("uploadButton");
            var sFileName = oFileUploader.getValue();

            // Salva il nome del file come variabile di stato
            this._sFileName = sFileName;

            oUploadButton.setEnabled(!!oFileUploader.getValue());
        },

        handleUploadComplete: function (oEvent) {
            var sResponse = "File upload complete. Status: 200",
                iHttpStatusCode = parseInt(/\d{3}/.exec(sResponse)[0]),
                sMessage;

            if (sResponse) {
                sMessage = iHttpStatusCode === 200 ? sResponse + " (Upload Success)" : sResponse + " (Upload Error)";
                MessageToast.show(sMessage);
            }

            if (iHttpStatusCode === 200) {
                var sFileName = this._sFileName;
                var oModel = this.getView().getModel("invoice");
                var aData = oModel.getProperty("/Invoices");

                // Aggiunta del nuovo file con nome e altri campi vuoti
                aData.push({
                    DocName: sFileName,
                    StatoFattura: "To Register",
                    CodiceStato: "01",
                    TipoFattura: "Digatal",
                    Fornitore: "Agency C",
                    Importo: "1500 EUR",
                    ConfidenceRate: {

                        "value": "80-100",

                        "state": "Success",

                        "icon": "sap-icon://trend-up"

                    },
                });

                //oModel.setProperty("/Invoices", aData);
            }
            oModel.refresh(true);
            this.onPressClose();
        },

        handleUploadPress: function () {

            var that = this;
            var oFileUploader = this.byId("fileUploader");
            var oUploadButton = this.byId("uploadButton");
            var sFileName = oFileUploader.getValue();

            if (!sFileName) {
                MessageToast.show(this.i18n.getText("uploadFileSelectError"));
                return;
            }

            var sFileExtension = sFileName.split('.').pop().toLowerCase();
            if (sFileExtension !== "pdf") {
                MessageToast.show(this.i18n.getText("uploadFileError"));
                return;
            }

            oFileUploader.checkFileReadable().then(async function () {
                // Ottieni il file dal FileUploader
                var oFile = oFileUploader.oFileUpload.files[0];

                if (!oFile) {
                    MessageToast.show(that.i18n.getText("uploadFileSelectError"));
                    return;
                }
                BusyIndicator.show(0);
                // Chiama la funzione di upload del BaseController
                return await that.uploadDocumentJobs(oFile);
            }).then(async function (oResponse) {
                // Upload completato con successo
                MessageToast.show(that.i18n.getText("uploadSuccess"));

                // Pulisci il file uploader
                oFileUploader.clear();
                oUploadButton.setEnabled(false);

                // Chiudi il dialog
                that.onPressClose();
                await that._onRouteMatched();
                // Ricarica la lista delle fatture
                //that.onFilterSelect(null, that.getView().byId("idIconTabBar").getSelectedKey());
                BusyIndicator.hide();
            }).catch(function (error) {
                MessageToast.show(that.i18n.getText("fileNotReadable") || "Errore durante la lettura del file");
                console.error("Upload error:", error);
                BusyIndicator.hide();
            });
        },

        onPressPost: function () {
            var oTable = this.byId("tableToRegister");
            var aSelectedItems = oTable.getSelectedItems();
            var oModel = this.getView().getModel("invoice");

            if (aSelectedItems.length === 0) {
                MessageBox.warning(this.i18n.getText("noSelectionMessage"));
                return;
            }

            MessageBox.confirm(this.i18n.getText("postMessageText"), {
                title: this.i18n.getText("postMessageTitle"),
                actions: [MessageBox.Action.YES, MessageBox.Action.NO],
                onClose: function (oAction) {
                    if (oAction === MessageBox.Action.YES) {
                        var aDocumentNumbers = [];

                        aSelectedItems.forEach(function (oItem) {
                            var oContext = oItem.getBindingContext("invoice");
                            var oData = oContext.getObject();
                            oData.status = "CONFIRMED";
                            oData.StatoFattura = "Registered";
                            var today = new Date();
                            var formattedDate = today.toISOString().split("T")[0];
                            oData.DataRegistrazione = formattedDate;
                            if (oData.NumeroDocumentoSAP) {
                                aDocumentNumbers.push(oData.NumeroDocumentoSAP);
                            }
                        });

                        oTable.removeSelections();
                        oModel.refresh(true);

                        // Riapplica i filtri per aggiornare entrambe le tabelle


                        if (aDocumentNumbers.length > 0) {
                            MessageBox.success(this.i18n.getText("savedMessage", [aDocumentNumbers.join(", ")]));
                        } else {
                            MessageBox.success(this.i18n.getText("savedMessageNoDoc"));
                        }
                    }
                }.bind(this)
            });
        },

        onSearch: function (oEvent) {
            // Ottieni il valore di ricerca
            var sQuery = oEvent.getParameter("query") || oEvent.getParameter("newValue");

            // Ottieni il binding dei rows della Grid Table
            var oTable = this.byId("tableToRegister");
            var oBinding = oTable.getBinding("rows");

            // Crea i filtri per cercare in tutte le colonne
            var aFilters = [];

            if (sQuery && sQuery.length > 0) {
                // Cerca in tutti i campi della fattura
                aFilters.push(new Filter({
                    filters: [
                        new Filter("fileName", FilterOperator.Contains, sQuery),
                        /* new Filter("documentType", FilterOperator.Contains, sQuery),
                        new Filter("created", FilterOperator.Contains, sQuery) */
                    ],
                    and: false // OR tra i filtri (almeno uno deve corrispondere)
                }));

                aFilters.push(new Filter("status", FilterOperator.NE, "CONFIRMED"));
            }

            // Applica i filtri al binding
            oBinding.filter(aFilters);
            if (!sQuery) {
                this.onFilterSelect(null, "DONE");
            }

        },

        onSearchReg: function (oEvent) {
            // Ottieni il valore di ricerca
            var sQuery = oEvent.getParameter("query") || oEvent.getParameter("newValue");

            // Ottieni il binding dei rows della Grid Table
            var oTable = this.byId("tableRegistered");
            var oBinding = oTable.getBinding("rows");

            // Crea i filtri per cercare in tutte le colonne
            var aFilters = [];

            if (sQuery && sQuery.length > 0) {
                // Cerca in tutti i campi della fattura
                aFilters.push(new Filter({
                    filters: [
                        new Filter("fileName", FilterOperator.Contains, sQuery),
                        /* new Filter("documentType", FilterOperator.Contains, sQuery),
                        new Filter("created", FilterOperator.Contains, sQuery) */
                    ],
                    and: false // OR tra i filtri (almeno uno deve corrispondere)
                }));
                aFilters.push(new Filter("status", FilterOperator.EQ, "CONFIRMED"));
            }

            // Applica i filtri al binding
            oBinding.filter(aFilters);
            if (!sQuery) {
                this.onFilterSelect(null, "CONFIRMED");
            }
        },

        onStartAutomation: async function () {
            try {
                BusyIndicator.show(0);

                // Costruisci l'URL usando l'approuter e la destination
                var appId = this.getOwnerComponent().getManifestEntry("/sap.app/id");
                var appPath = appId.replaceAll(".", "/");
                var appModulePath = jQuery.sap.getModulePath(appPath);

                // Endpoint attraverso la destination DestAutomation configurata nell'approuter
                // Il prefisso /bpa-automation/ viene mappato dall'xs-app.json alla destination
                var sBPAEndpoint = appModulePath + "/public/irpa/runtime/v1/apiTriggers/9c54d554-ecae-4988-bc4c-90895a7c1f63/runs";
                var sApiKey = "7HGxPUCN183Cils8ip4k4C3N4BoPYqlP";

                console.log("BPA Endpoint URL:", sBPAEndpoint);

                // Prepara il payload per l'automazione
                var oPayload = {
                    "context": {}
                };

                // Chiamata al trigger SAP BPA attraverso l'approuter
                var that = this;
                return new Promise(function (resolve, reject) {
                    $.ajax({
                        url: sBPAEndpoint,
                        type: "POST",
                        headers: {
                            "Accept": "application/json",
                            "Content-Type": "application/json",
                            "API-Key": sApiKey
                        },
                        data: JSON.stringify(oPayload),
                        success: function (oData, textStatus, jqXHR) {
                            console.log("BPA Automation triggered successfully:", oData);
                            MessageToast.show("Automazione avviata con successo!");
                            BusyIndicator.hide();
                            resolve(oData);
                        },
                        error: function (jqXHR, textStatus, errorThrown) {
                            var sErrorMessage = "Errore durante l'avvio dell'automazione";

                            if (jqXHR.responseJSON && jqXHR.responseJSON.error) {
                                sErrorMessage += ": " + jqXHR.responseJSON.error.message;
                            } else if (jqXHR.statusText) {
                                sErrorMessage += ": " + jqXHR.statusText + " (Status: " + jqXHR.status + ")";
                            }

                            console.error("Error triggering BPA automation:", {
                                status: jqXHR.status,
                                statusText: jqXHR.statusText,
                                response: jqXHR.responseText,
                                error: errorThrown
                            });

                            MessageBox.error(sErrorMessage);
                            BusyIndicator.hide();
                            reject({
                                status: jqXHR.status,
                                message: sErrorMessage,
                                details: jqXHR.responseText
                            });
                        }
                    });
                });

            } catch (error) {
                console.error("Error in onStartAutomation:", error);
                BusyIndicator.hide();
            }
        },

        onRefresh: function () {
            this._onRouteMatched();
        }



    });
});
